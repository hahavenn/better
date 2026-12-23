import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getRouterParam,
  readBody,
} from "#imports";

import type { PasswordResult } from "~~/shared/apiResponses/spaces/values/passwords/index.js";

import { API_ROUTER_PARAMETERS } from "~~/server/constants/api.js";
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
    summary: "Replace an entry at its expected version",
    description:
      "Replace an entry at its expected version. Requires an authenticated owner. Each space holds up to 100 entries. Each description allows up to 10000 UTF-16 code units. Never submit a master password. Sensitive responses must not be cached.",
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
      {
        in: "path",
        name: "entryId",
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
                contentRevision: 3,
                wrappingRevision: 1,
              },
              rows: [
                {
                  id: "d03b5e17-389b-420f-9358-c6b125ab906a",
                  createdAt: "2026-04-26T15:49:30.472Z",
                  updatedAt: "2026-04-27T15:49:30.472Z",
                  version: 2,
                  login: null,
                  password: null,
                  description: null,
                },
              ],
              cursor: null,
              state: "done",
              id: "d03b5e17-389b-420f-9358-c6b125ab906a",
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
            fields: {
              login: "demo",
              password: "example",
              description: "Sample",
            },
            entry: {
              id: "d03b5e17-389b-420f-9358-c6b125ab906a",
              version: 1,
            },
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
    const command = validateCommand("update", body);

    if (
      command?.action !== "update" ||
      command.body.entry.id !==
        getRouterParam(event, API_ROUTER_PARAMETERS.PASSWORD_ENTRIES.ID)
    ) {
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
