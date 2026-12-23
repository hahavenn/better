import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { PasswordCreationLookupResponse } from "~~/shared/apiResponses/spaces/values/passwords/index.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { validateContext } from "~~/shared/validators/spaces/values/passwords/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensurePasswordRequest from "~~/server/guards/ensurePasswordRequest.js";

import PasswordsService from "~~/server/services/spaces/values/passwords/index.js";

defineRouteMeta({
  openAPI: {
    tags: [
      "Passwords",
    ],
    summary: "Find a created vault by its creation context",
    description:
      "Find a created vault by its creation context. Requires an authenticated owner. Never submit a master password. Sensitive responses must not be cached.",
    parameters: [],
    responses: {
      "200": {
        description: "Success",
        content: {
          "application/json": {
            example: {
              id: "d03b5e17-389b-420f-9358-c6b125ab906a",
            },
          },
        },
      },
      "400": {
        description: "Invalid input",
      },
      "401": {
        description: "Missing session",
      },
      "403": {
        description: "Invalid access",
      },
      "404": {
        description: "Resource not found",
      },
      "409": {
        description: "Conflict or capacity exceeded",
      },
      "500": {
        description: "Vault unavailable",
      },
      "503": {
        description: "Retry transaction",
      },
      "507": {
        description: "Insufficient storage",
      },
    },
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            cryptoContextId: "d03b5e17-389b-420f-9358-c6b125ab906a",
          },
        },
      },
    },
  },
});

export default defineEventHandler({
  async handler(event): Promise<PasswordCreationLookupResponse> {
    const userId = await ensureAuth(event);
    ensurePasswordRequest(event);

    const body: unknown = await readBody(event).catch(() => null);
    const context = validateContext(body);

    if (!context) {
      throw createError({
        status: 400,
        statusText: "Invalid vault request",
      });
    }

    const result = await PasswordsService.resolveCreation(
      userId,
      context.cryptoContextId,
    );

    if ("error" in result) {
      throw createError({
        status: serviceErrorStatus(result.error, {
          [CustomError.codes.NOT_FOUND]: 404,
        }),
        statusText: result.error.message,
      });
    }

    return result.data;
  },
});
