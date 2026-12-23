import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { PasswordResult } from "~~/shared/apiResponses/spaces/values/passwords/index.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { validateCommand } from "~~/shared/validators/spaces/values/passwords/index.js";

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
    summary: "Prepare the next encrypted batch",
    description:
      "Prepare the next encrypted batch. Requires an authenticated owner. Each space holds up to 100 entries. Each description allows up to 10000 UTF-16 code units. Never submit a master password. Sensitive responses must not be cached.",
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
              summary: {
                count: 0,
                mode: "server",
                generation: 1,
                contentRevision: 1,
                wrappingRevision: 1,
              },
              rows: [],
              cursor: null,
              state: "pending",
              id: null,
              offset: 1,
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
            operationId: "785490f9-45bf-4a92-b05f-12c66d58bc62",
            access: {
              mode: "server",
              generation: 1,
              contentRevision: 1,
              wrappingRevision: 1,
              dek: null,
            },
            offset: 0,
            records: [
              {
                login: "demo",
                password: "example",
                description: "Sample",
                createdAt: null,
                updatedAt: null,
              },
            ],
            nextKey: null,
          },
        },
      },
    },
  },
});

export default defineEventHandler({
  async handler(event): Promise<PasswordResult> {
    const userId = await ensureAuth(event);
    ensurePasswordRequest(event);

    const spaceId = ensureCorrectSpaceId(event);
    const body: unknown = await readBody(event).catch(() => null);
    const command = validateCommand("part", body);

    if (!command) {
      throw createError({
        status: 400,
        statusText: "Invalid vault request",
      });
    }

    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.PASSWORDS);

    const result = await PasswordsService.execute(userId, spaceId, command);

    if ("error" in result) {
      throw createError({
        status: serviceErrorStatus(result.error, {
          [CustomError.codes.INVALID]: 400,
          [CustomError.codes.INVALID_KEY]: 403,
          [CustomError.codes.NOT_FOUND]: 404,
          [CustomError.codes.CONFLICT]: 409,
        }),
        statusText: result.error.message,
      });
    }

    return result.data;
  },
});
