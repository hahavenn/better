import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  readBody,
} from "#imports";

import type { NotesMoveManyResponse } from "~~/shared/apiResponses/workspaces/values/notes/moveMany.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceType from "~~/server/guards/ensureWorkspaceType.js";

import NotesService from "~~/server/services/workspaces/values/notes/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Atomically move selected notes by a strict body containing targetWorkspaceId and a non-empty array of unique noteIds, or move every note when the strict target-only body is combined with moveAll=true. Notes preserve identity and form a source-ordered block at the start of the target Notes workspace.",
    parameters: [
      {
        description: "Id of the source workspace",
        example: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
        in: "path",
        name: "workspaceId",
        required: true,
        schema: {
          format: "uuid",
          type: "string",
        },
      },
      {
        description:
          "Explicit opt-in for moving every note. Must equal true and may only be combined with the target-only body.",
        example: "true",
        in: "query",
        name: "moveAll",
        required: false,
        schema: {
          enum: [
            "true",
          ],
          type: "string",
        },
      },
    ],
    requestBody: {
      content: {
        "application/json": {
          examples: {
            all: {
              value: {
                targetWorkspaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
              },
            },
            selected: {
              value: {
                noteIds: [
                  "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                  "85e878d6-d3f9-4654-8e22-77de0d57475e",
                ],
                targetWorkspaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
              },
            },
          },
        },
      },
      required: true,
    },
    responses: {
      200: {
        content: {
          "application/json": {
            example: [
              {
                afterId: null,
                canBeComplete: true,
                createdAt: "2026-10-22T11:00:00.000Z",
                id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                name: "Moved note",
                updatedAt: "2026-10-22T12:00:00.000Z",
                values: [],
                workspaceId: "58b41626-d8c7-4fe7-b992-3092a00d9f36",
              },
            ],
          },
        },
        description: "Moved full notes in source display order",
      },
      400: {
        description:
          "Invalid source id, body or query; source equals target; or selected and move-all modes were combined",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Source or target workspace not found, not owned by the requester, target is not a notes workspace, or at least one selected note does not belong to the source",
      },
      500: {
        description: "Server error when moving notes",
      },
      503: {
        description: "Temporary database conflict, try again later",
      },
    },
    summary: "Move selected or all notes to another workspace",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesMoveManyResponse> {
    const userId = await ensureAuth(event);
    const sourceWorkspaceId = ensureCorrectWorkspaceId(event);
    await ensureUserOwnWorkspace(userId, sourceWorkspaceId);

    const body = await readBody(event);
    const query = getQuery(event);
    let noteIds: string[] | null;
    let targetWorkspaceId: string;

    if (Object.keys(query).length > 0) {
      const queryValidation = NotesValidator.moveAllQuery(query);
      if (queryValidation.error) {
        throw createError({
          status: 400,
          statusText: queryValidation.error,
        });
      }
      const bodyValidation = NotesValidator.toMove(body);
      if (!bodyValidation.data) {
        throw createError({
          status: 400,
          statusText: bodyValidation.error,
        });
      }
      noteIds = null;
      targetWorkspaceId = bodyValidation.data.targetWorkspaceId;
    } else {
      const bodyValidation = NotesValidator.toMoveMany(body);
      if (!bodyValidation.data) {
        throw createError({
          status: 400,
          statusText: bodyValidation.error,
        });
      }
      noteIds = bodyValidation.data.noteIds;
      targetWorkspaceId = bodyValidation.data.targetWorkspaceId;
    }

    if (targetWorkspaceId === sourceWorkspaceId) {
      throw createError({
        status: 400,
        statusText: "Target workspace must be different from source workspace",
      });
    }

    await ensureUserOwnWorkspace(userId, targetWorkspaceId);
    await ensureWorkspaceType(targetWorkspaceId, WORKSPACE_TYPES.NOTES);

    const result = await NotesService.moveMany(
      sourceWorkspaceId,
      noteIds,
      targetWorkspaceId,
    );
    if (result.error) {
      const status =
        result.error.code === CustomError.codes.NOT_FOUND
          ? 404
          : result.error.code === CustomError.codes.RETRY
            ? 503
            : 500;
      throw createError({
        status,
        statusText: result.error.message,
      });
    }

    return result.data;
  },
});
