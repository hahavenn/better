import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  sendNoContent,
  sendStream,
  setHeader,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureFileId from "~~/server/guards/ensureFileId.js";

import UserProfilesService from "~~/server/services/userProfiles/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Read the current owned avatar",
    description:
      "Authenticated GET/HEAD for the current avatar version only. Removed, replaced and foreign versions return 404. Private responses are never stored in browser caches.",
    tags: [
      "Profile",
    ],
    parameters: [
      {
        in: "path",
        name: "id",
        required: true,
        schema: {
          type: "string",
          format: "uuid",
        },
        description: "Current avatar version UUID",
      },
    ],
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      200: {
        description: "Prepared PNG bytes; HEAD returns headers only",
        content: {
          "image/png": {
            example: "binary PNG bytes",
          },
        },
      },
      401: {
        description: "Missing or invalid session",
      },
      404: {
        description: "Current owned avatar not found",
      },
      405: {
        description: "Only GET and HEAD are allowed",
      },
      500: {
        description: "Unexpected storage failure",
      },
      503: {
        description: "Temporary database failure",
      },
    },
  },
});

export default defineEventHandler(async (event) => {
  const userId = await ensureAuth(event);
  const id = ensureFileId(event);
  setHeader(event, "Cache-Control", "private, no-store");
  if (event.method !== "GET" && event.method !== "HEAD") {
    throw createError({
      status: 405,
      statusText: "Method not allowed",
    });
  }
  const result = await UserProfilesService.getAvatarContent(userId, id);
  if (result.error) {
    let status: number;
    switch (result.error.code) {
      case CustomError.codes.NOT_FOUND: {
        status = 404;
        break;
      }
      case CustomError.codes.STORAGE: {
        status = 507;
        break;
      }
      case CustomError.codes.RETRY: {
        status = 503;
        break;
      }
      default: {
        status = 500;
        break;
      }
    }
    throw createError({
      status,
      statusText: result.error.message,
    });
  }
  const { handle, avatar } = result.data;
  if (event.node.res.destroyed) {
    await handle.close();
    return;
  }
  setHeader(event, "Content-Type", "image/png");
  setHeader(event, "Content-Length", avatar.size);
  setHeader(event, "X-Content-Type-Options", "nosniff");
  setHeader(event, "Content-Security-Policy", "sandbox; default-src 'none'");
  if (event.method === "HEAD") {
    await handle.close();
    return sendNoContent(event, 200);
  }
  const stream = handle.createReadStream();
  const release = () => stream.destroy();
  event.node.res.once("close", release);
  try {
    return await sendStream(event, stream);
  } finally {
    event.node.res.off("close", release);
    stream.destroy();
    await handle.close();
  }
});
