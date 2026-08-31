import type { NoteValueDataToCreate } from "~~/shared/types/notesValues.js";

/**
 * Base data for note value creation
 *
 * `noteId` can be `null` when note value is created inside note
 */
type NoteValueBaseDataToCreate = Omit<NoteValueDataToCreate, "noteId"> & {
  noteId: NoteValueDataToCreate["noteId"] | null;
};

/**
 * Create base note value data with default values
 *
 * Defaults:
 * - `canBeComplete` = `false`
 * - `complete` = `false`
 * - `id` = `null`
 * - `type` = `"text"`
 * - `value` = `"Value_1"`
 *
 * @param noteId - note id to set in the note value data (null for creation inside note)
 * @param overrides - optional overrides for default values
 */
export default function (
  noteId: NoteValueBaseDataToCreate["noteId"] = null,
  overrides?: Partial<NoteValueBaseDataToCreate>,
): NoteValueBaseDataToCreate {
  return {
    canBeComplete: false,
    complete: false,
    id: null,
    noteId,
    type: "text",
    value: "Value_1",
    ...overrides,
  };
}
