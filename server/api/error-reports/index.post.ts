import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { ErrorReportsCreateResponse } from "~~/shared/apiResponses/errorReports/create.js";

import {
  MAX_ERROR_REPORT_BODY_BYTES,
  MAX_ERROR_REPORT_METADATA_BYTES,
} from "~~/server/constants/errorReports.js";
import { ERROR_REPORT_FILE_TOO_LARGE } from "~~/shared/constants/errorReports.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import FilesUtils from "~~/server/utils/files/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import ErrorReportsValidator from "~~/shared/validators/errorReports/index.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Create anonymous feedback (type error by default or suggestion) without requiring or storing the user's identity. Accepts JSON or multipart/form-data with one JSON report field and up to 10 files fields, each at most 20,000,000 bytes. Attachments are private; publication succeeds only after all originals and metadata are saved. The server validates and serializes the latest client action log.",
    requestBody: {
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            required: [
              "report",
            ],
            properties: {
              report: {
                type: "string",
                description:
                  "JSON-encoded report matching the application/json example",
              },
              files: {
                type: "array",
                maxItems: 10,
                items: {
                  type: "string",
                  format: "binary",
                },
                description: "Optional files, at most 20,000,000 bytes each",
              },
            },
          },
        },
        "application/json": {
          example: {
            type: "error",
            actions: [
              {
                baseSettings: '{"deleteRequiresPassword":false,"pinned":false}',
                createdAt: "2026-10-06T12:34:56.789Z",
                route: "/en",
                settings:
                  '{"defaultExpanded":true,"deleteNoteItemsWithoutConfirm":false,"deleteNotesWithoutConfirm":false,"progressBar":true}',
                target: "space.delete",
                spaceType: "notes",
              },
            ],
            description: "The space did not disappear after deletion.",
            route: "/en",
            screen: {
              devicePixelRatio: 1,
              height: 1080,
              width: 1920,
            },
          },
        },
      },
      required: true,
    },
    responses: {
      201: {
        content: {
          "application/json": {
            example: {
              id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
            },
          },
        },
        description: "Error report created",
      },
      400: {
        description: "Invalid request body",
      },
      413: {
        description: "Request body or attachment exceeds its size limit",
      },
      415: {
        description: "Unsupported request Content-Type",
      },
      507: {
        description:
          "File quota, disk reserve, unavailable capacity inspection or database disk exhaustion; automatic retries are disabled",
      },
      500: {
        description: "Fatal error occurred",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Create an error report",
    tags: [
      "Error reports",
    ],
  },
});

export default defineEventHandler({
  /**
   * Accept anonymous feedback after validating metadata and originals.
   *
   * @param event - JSON or multipart submission
   * @return Server-generated UUID after successful publication
   */
  async handler(event): Promise<ErrorReportsCreateResponse> {
    let body: unknown;
    try {
      body = await FilesUtils.readFormBody(
        event,
        MAX_ERROR_REPORT_BODY_BYTES,
        MAX_ERROR_REPORT_METADATA_BYTES,
      );
    } catch (error) {
      if (!CustomError.check(error)) {
        throw error;
      }
      let status: number;
      switch (error.code) {
        case CustomError.codes.INVALID: {
          status = 400;
          break;
        }
        case CustomError.codes.TOO_LARGE: {
          status = 413;
          break;
        }
        case CustomError.codes.UNSUPPORTED: {
          status = 415;
          break;
        }
        default: {
          status = 500;
          break;
        }
      }
      throw createError({
        status,
        statusText: error.message,
      });
    }
    const validation = ErrorReportsValidator.request(body);
    if (!validation.data) {
      throw createError({
        status: validation.error === ERROR_REPORT_FILE_TOO_LARGE ? 413 : 400,
        statusText: validation.error,
      });
    }

    const result = await ErrorReportsService.create(
      validation.data.report,
      validation.data.attachments,
    );
    if (result.error) {
      throw createError({
        status:
          result.error.code === CustomError.codes.TOO_LARGE
            ? 413
            : serviceErrorStatus(result.error),
        statusText: result.error.message,
      });
    }

    setResponseStatus(event, 201);
    return {
      id: result.data.id,
    };
  },
});
