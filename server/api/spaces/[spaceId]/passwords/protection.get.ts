import { createError, defineEventHandler, defineRouteMeta } from "#imports";

import type { PasswordProtectionResponse } from "~~/shared/apiResponses/spaces/values/passwords/index.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensurePasswordRequest from "~~/server/guards/ensurePasswordRequest.js";
import ensureSpaceType from "~~/server/guards/ensureSpaceType.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import PasswordsService from "~~/server/services/spaces/values/passwords/index.js";

defineRouteMeta({
  openAPI: {
    tags: [
      "Passwords",
    ],
    summary: "Get the client envelope and non-secret metadata",
    description:
      "Get the client envelope and non-secret metadata. Requires an authenticated owner. Never submit a master password. Sensitive responses must not be cached.",
    parameters: [
      {
        in: "path",
        name: "spaceId",
        required: true,
        schema: {
          type: "string",
          format: "uuid",
        },
      },
    ],
    responses: {
      "200": {
        description: "Success",
        content: {
          "application/json": {
            example: {
              count: 0,
              mode: "server",
              generation: 1,
              contentRevision: 1,
              wrappingRevision: 1,
              cryptoContextId: "d03b5e17-389b-420f-9358-c6b125ab906a",
              envelope: null,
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
  },
});

export default defineEventHandler({
  async handler(event): Promise<PasswordProtectionResponse> {
    const userId = await ensureAuth(event);
    ensurePasswordRequest(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.PASSWORDS);

    const result = await PasswordsService.getProtection(userId, spaceId);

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
