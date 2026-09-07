import type { NoteDataToCreate } from "~~/shared/types/workspaces/values/notes/index.js";

/**
 * Base data for note creation
 *
 * `workspaceId` can be `null` when note is created inside workspace
 */
type NoteBaseDataToCreate = Omit<NoteDataToCreate, "workspaceId"> & {
  workspaceId: NoteDataToCreate["workspaceId"] | null;
};

/**
 * Create base note data with default values
 *
 * Defaults:
 * - `afterId` = `null`
 * - `id` = `null`
 * - `name` = `"Note_1"`
 * - `values` = `[]`
 *
 * @param workspaceId - workspace id to set in the note data (null for creation inside workspace)
 * @param overrides - optional overrides for default values
 */
export default function (
  workspaceId: NoteBaseDataToCreate["workspaceId"] = null,
  overrides?: Partial<NoteBaseDataToCreate>,
): NoteBaseDataToCreate {
  return {
    afterId: null,
    id: null,
    name: "Note_1",
    values: [],
    workspaceId,
    ...overrides,
  };
}
