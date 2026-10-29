import { createError } from "#imports";

import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";

import NoteItemsService from "~~/server/services/spaces/values/notes/items/noteItems/index.js";

export default async function (
  noteItemId: DbNoteItem["id"],
  noteId: DbNote["id"],
) {
  const noteIdFromDb = (
    await NoteItemsService.getById(noteItemId, [
      "noteId",
    ])
  ).data?.noteId;
  if (noteId !== noteIdFromDb) {
    throw createError({
      status: 404,
      statusText: "NoteItem not found",
    });
  }
}
