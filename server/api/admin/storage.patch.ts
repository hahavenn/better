import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseHeader,
} from "#imports";

import type { AdminStorageResponse } from "~~/shared/apiResponses/admin/storage.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import validateStorage from "~~/shared/validators/storage.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import StorageService from "~~/server/services/storage/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Replace file storage policy",
    description:
      "Verify the current administrator password and compare revision before atomically saving all byte limits. Capacity bounds include unfinished uploads and a separate free disk reserve. The response includes the connected PostgreSQL database size, or null if its optional measurement fails. No password verification preflight is required.",
    tags: [
      "Admin",
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            maxFileBytes: 100_000_000,
            maxStorageBytes: 10_000_000_000,
            reserveBytes: 2_000_000_000,
            revision: 0,
            password: "current password",
          },
        },
      },
    },
    responses: {
      200: {
        description: "Authoritative policy and current capacity",
        content: {
          "application/json": {
            example: {
              databaseBytes: 8_000_000,
              settings: {
                maxFileBytes: 100_000_000,
                maxStorageBytes: 10_000_000_000,
                reserveBytes: 2_000_000_000,
                revision: 1,
              },
              capacity: {
                usedBytes: 1_000_000,
                reservedBytes: 0,
                diskFreeBytes: 20_000_000_000,
                diskTotalBytes: 40_000_000_000,
                maxStorageBytes: 18_001_000_000,
                availableBytes: 9_999_000_000,
              },
            },
          },
        },
      },
      401: {
        description: "Missing or invalid session",
      },
      403: {
        description:
          "Administrative access denied or incorrect current password",
      },
      409: {
        description: "Expected policy revision is stale; no values were saved",
      },
      422: {
        description: "Invalid input or limits no longer fit capacity",
        content: {
          "application/json": {
            example: {
              statusCode: 422,
              statusMessage: "Storage limits no longer fit available capacity",
              data: {
                minStorageBytes: 1_000_000,
                maxStorageBytes: 18_001_000_000,
                maxReserveBytes: 20_000_000_000,
              },
            },
          },
        },
      },
      507: {
        description:
          "Storage inspection unavailable or disk capacity exhausted; do not automatically retry",
      },
      500: {
        description: "Unexpected persistence failure",
      },
      503: {
        description: "Temporary persistence contention; retry later",
      },
    },
  },
});

export default defineEventHandler(
  async (event): Promise<AdminStorageResponse> => {
    const userId = await ensureAuth(event);
    setResponseHeader(event, "Cache-Control", "private, no-store");
    await ensureAdminAccess(userId);
    const input = validateStorage(await readBody(event));
    if (!input.success) {
      throw createError({
        statusCode: 422,
        statusMessage: "Invalid storage settings",
      });
    }
    const result = await StorageService.update(userId, input.data);
    if (result.error) {
      const code = result.error.code;
      throw createError({
        statusCode:
          code === CustomError.codes.CONFLICT
            ? 409
            : code === CustomError.codes.INVALID
              ? 422
              : code === CustomError.codes.WRONG_PASSWORD
                ? 403
                : serviceErrorStatus(result.error),
        statusMessage: result.error.message,
        data: "data" in result.error ? result.error.data : undefined,
      });
    }
    return result.data;
  },
);
