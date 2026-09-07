import type { NoteValueDataToCreate } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

/**
 * Base data for note value creation
 *
 * `noteId` can be `null` when note value is created inside note
 */
type NoteValueNullableDataToCreate = Omit<NoteValueDataToCreate, "noteId"> & {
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
 * @param noteId - note id to set in the note value data
 * @param overrides - optional overrides for default values
 */
export default function (
  noteId: string,
  overrides?: Partial<NoteValueNullableDataToCreate>,
): NoteValueDataToCreate;
/**
 * Create base note value data with default values for creation inside note /
 * workspace (`noteId` is assigned by the server)
 *
 * @param noteId - must be `null` for creation inside note / workspace
 * @param overrides - optional overrides for default values
 */
export default function (
  noteId?: null,
  overrides?: Partial<NoteValueNullableDataToCreate>,
): NoteValueNullableDataToCreate;
export default function (
  noteId?: string | null,
  overrides?: Partial<NoteValueNullableDataToCreate>,
): NoteValueDataToCreate | NoteValueNullableDataToCreate {
  return {
    canBeComplete: false,
    complete: false,
    id: null,
    noteId: noteId ?? null,
    type: "text",
    value: "Value_1",
    ...overrides,
  };
}
