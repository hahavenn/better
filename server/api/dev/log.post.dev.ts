import { appendFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";
import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getHeader,
  readRawBody,
  setResponseHeader,
  setResponseStatus,
} from "#imports";

const MAX_EVENT_BYTES = 64 * 1024;
const LOGS_DIRECTORY = resolve(process.cwd(), "logs");
const DEV_LOG = resolve(LOGS_DIRECTORY, "dev.logs");
const PRIVATE_FIELD =
  /password|passphrase|master|secret|token|cookie|authorization|credential|dek$|key$|envelope|ciphertext|fingerprint|login|description/i;

defineRouteMeta({
  openAPI: {
    tags: [
      "Dev",
    ],
    summary: "Record a local development event",
    description:
      "Append a JSON event to logs/dev.logs before or after sign-in. Development only. Send diagnostic data only. No session required.",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            stage: "load",
            status: 500,
          },
        },
      },
    },
    responses: {
      204: {
        description: "Event recorded",
      },
      400: {
        description: "Invalid JSON",
      },
      403: {
        description: "Cross-site request",
      },
      413: {
        description: "Event too large",
      },
      500: {
        description: "Log unavailable",
      },
    },
  },
});

/**
 * Append one timestamped JSON line to the development log.
 *
 * @description
 * Only serialize the supplied event, never request headers or session data.
 * Mask common secret fields as a precaution. Callers must omit private data.
 * @param data - JSON supplied by the developer
 */
async function appendEvent(data: unknown) {
  const line = `${JSON.stringify(
    {
      time: new Date().toISOString(),
      data,
    },
    (key, value) => (PRIVATE_FIELD.test(key) ? "[redacted]" : value),
  )}\n`;

  await mkdir(LOGS_DIRECTORY, {
    recursive: true,
  });
  await appendFile(DEV_LOG, line, {
    mode: 0o600,
  });
}

export default defineEventHandler({
  async handler(event) {
    setResponseHeader(event, "Cache-Control", "no-store");

    if (getHeader(event, "sec-fetch-site") === "cross-site") {
      throw createError({
        status: 403,
        statusText: "Forbidden",
      });
    }

    if (
      getHeader(event, "content-type")?.split(";")[0]?.trim() !==
      "application/json"
    ) {
      throw createError({
        status: 400,
        statusText: "Expected JSON",
      });
    }

    if (Number(getHeader(event, "content-length")) > MAX_EVENT_BYTES) {
      throw createError({
        status: 413,
        statusText: "Event too large",
      });
    }

    const raw = await readRawBody(event);
    if (raw && Buffer.byteLength(raw) > MAX_EVENT_BYTES) {
      throw createError({
        status: 413,
        statusText: "Event too large",
      });
    }

    let data: unknown;
    try {
      data = JSON.parse(raw ?? "");
    } catch {
      throw createError({
        status: 400,
        statusText: "Invalid JSON",
      });
    }

    try {
      await appendEvent(data);
    } catch {
      throw createError({
        status: 500,
        statusText: "Log unavailable",
      });
    }

    setResponseStatus(event, 204);
  },
});
