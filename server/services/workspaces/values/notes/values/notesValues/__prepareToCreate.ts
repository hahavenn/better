import { v4 } from "uuid";

import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

/**
 * Note value data to prepare with optional `tempId`
 */
type NoteValueToPrepare = Omit<DbNoteValue, "id"> & {
  tempId?: string | undefined;
};

/**
 * Prepare notesValues for creation
 *
 * `tempId` is stripped here, so it never reaches the database
 *
 * @param toCreate - data to create
 *
 * @returns prepared notesValues to create (same order as `toCreate`)
 */
export default function (toCreate: NoteValueToPrepare[]): DbNoteValue[] {
  return toCreate.map(({ tempId: _tempId, ...n }) => ({
    ...n,
    id: v4(),
  }));
}
