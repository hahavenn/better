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
    summary: "Copy, move or duplicate selected entries",
    description:
      "Transfer 1 to 100 distinct entries atomically. Copy within the source space to duplicate. Moving requires another space. The owner must have access to both spaces. The entire selection must fit the destination limit of 100 entries. The result ID is null for multiple entries. Never submit a master password. Sensitive responses must not be cached.",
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
                count: 1,
                mode: "server",
                generation: 1,
                contentRevision: 2,
                wrappingRevision: 1,
              },
              rows: [],
              cursor: null,
              state: "done",
              id: "1ad7989a-c826-4a3d-8f40-182214dec19e",
              offset: 0,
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
              contentRevision: 2,
              wrappingRevision: 1,
              dek: null,
            },
            entries: [
              {
                id: "d03b5e17-389b-420f-9358-c6b125ab906a",
                version: 1,
              },
            ],
            target: {
              id: "8ba1c4ff-b17a-423f-afc6-3973a9ad3319",
              access: {
                mode: "server",
                generation: 1,
                contentRevision: 1,
                wrappingRevision: 1,
                dek: null,
              },
            },
            move: false,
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
    const command = validateCommand("transfer", body);

    if (!command) {
      throw createError({
        status: 400,
        statusText: "Invalid vault request",
      });
    }

    await ensureUserOwnSpace(userId, spaceId);
    await ensureSpaceType(spaceId, SPACE_TYPES.PASSWORDS);

    if (command.action === "transfer" && command.body.target.id !== spaceId) {
      await ensureUserOwnSpace(userId, command.body.target.id);
      await ensureSpaceType(command.body.target.id, SPACE_TYPES.PASSWORDS);
    }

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
        data:
          result.available === null
            ? null
            : {
                available: result.available,
              },
      });
    }

    return result.data;
  },
});
