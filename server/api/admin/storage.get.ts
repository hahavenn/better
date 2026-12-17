import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseHeader,
} from "#imports";

import type { AdminStorageResponse } from "~~/shared/apiResponses/admin/storage.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import StorageService from "~~/server/services/storage/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Read file storage policy and capacity",
    description:
      "Administrative filesystem capacity, private bytes, outstanding upload promises and connected PostgreSQL database size. Null databaseBytes indicates an unavailable database measurement. Null capacity indicates unavailable filesystem inspection and prevents new file writes. Values use decimal bytes; statistics are never returned to ordinary users.",
    tags: [
      "Admin",
    ],
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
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
                revision: 0,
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
        description: "Administrative access denied",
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
    const result = await StorageService.overview();
    if (result.error) {
      throw createError({
        statusCode: serviceErrorStatus(result.error),
        statusMessage: result.error.message,
      });
    }
    return result.data;
  },
);
