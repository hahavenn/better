import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import SpacesService from "~~/server/services/spaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Update space with provided id.<br>All fields are optional - provide only fields to update.<br>Allowed fields: archivedAt (UTC ISO timestamp with milliseconds to archive and set updatedAt, null to restore), baseSettings (object with ordinary mutable base settings: pinned (boolean)), description (string, max 200 | null), name (string, max 100 | null), settings (object with type-specific settings, e.g. defaultExpanded (boolean), deleteNoteItemsWithoutConfirm (boolean), deleteNotesWithoutConfirm (boolean), progressBar (boolean) for 'notes'), updatedAt (ISO date string). Archive and pin changes must be separate. Deletion protection is changed only through the dedicated password-aware endpoint.<br>Fields createdAt, id, type and userId cannot be updated.",
    parameters: [
      {
        description: "Id of space to update",
        example: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
        in: "path",
        name: "spaceId",
        required: true,
        schema: {
          format: "uuid",
          type: "string",
        },
      },
    ],
    requestBody: {
      content: {
        "application/json": {
          example: {
            baseSettings: {
              pinned: true,
            },
            description: "My new description",
            name: "My new name",
            settings: {
              defaultExpanded: false,
              deleteNoteItemsWithoutConfirm: true,
              deleteNotesWithoutConfirm: true,
              progressBar: true,
            },
            updatedAt: "2026-04-26T15:49:30.472Z",
          },
        },
      },
      required: true,
    },
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      204: {
        description: "Success updating space",
      },
      400: {
        description: "Invalid space id or data to process",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description: "Space not found to process",
      },
      409: {
        description: "Cannot change pinning of an archived space",
      },
      500: {
        description: "Fatal",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Update space with provided id",
    tags: [
      "Spaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event) {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);

    const body = await readBody(event);

    const spaceType = (
      await SpacesService.getById(spaceId, [
        "type",
      ])
    ).data?.type;
    if (!spaceType) {
      throw createError({
        status: 404,
        statusText: "Space not found",
      });
    }

    const updateSpaceDataValidation = SpacesValidator.toUpdate(body, spaceType);
    if (!updateSpaceDataValidation.data) {
      throw createError({
        status: 400,
        statusText: updateSpaceDataValidation.error,
      });
    }
    const toUpdate = updateSpaceDataValidation.data;

    const updateResult = await SpacesService.updateById(
      spaceId,
      toUpdate,
      spaceType,
    );
    if (updateResult.error) {
      throw createError({
        status: serviceErrorStatus(updateResult.error, {
          conflict: 409,
          notFound: 404,
        }),
        statusText: updateResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
