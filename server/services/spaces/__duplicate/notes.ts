import type z from "zod";

import type SpacesNotesToCreateSchema from "~~/shared/schemas/spaces/__toCreateMap/notes.js";
import type { SpaceFull } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";

/**
 * Per-type part of the create data for `notes` spaces
 */
type NotesPerTypeDataToCreate = z.output<typeof SpacesNotesToCreateSchema>;

/**
 * Build the `notes` space per-type part of the duplicate create data
 *
 * @description
 * The type-specific `settings` are copied as is. The notes (space
 * values) are sorted into their display order and their `afterId` is reset,
 * so the creation rebuilds the `afterId` chain in the same order. Each
 * note's items are full copies with their `complete` states, but with
 * fresh identity — ids, links and timestamps are `null` and get generated
 * by the server during the creation
 *
 * @param original - full original space to duplicate
 *
 * @return per-type part of the create data (`type`, `settings`, `values`)
 */
export default function (original: SpaceFull): NotesPerTypeDataToCreate {
  if (original.type !== SPACE_TYPES.NOTES) {
    throw new Error("Unexpected space type");
  }
  return {
    settings: original.settings,
    type: SPACE_TYPES.NOTES,
    values: SharedNotesHelper.sortByAfterId(original.values).map((n) => ({
      afterId: null,
      canBeComplete: n.canBeComplete,
      palette: n.palette,
      createdAt: null,
      id: null,
      name: n.name,
      updatedAt: null,
      items: n.items.map((item) => ({
        complete: item.complete,
        createdAt: null,
        id: null,
        noteId: null,
        type: item.type,
        updatedAt: null,
        file: item.file,
        fileId: item.fileId,
        value: item.value,
      })),
      spaceId: null,
    })),
  };
}
