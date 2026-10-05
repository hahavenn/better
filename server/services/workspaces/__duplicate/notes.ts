import type z from "zod";

import type WorkspacesNotesToCreateSchema from "~~/shared/schemas/workspaces/__toCreateMap/notes.js";
import type { WorkspaceFull } from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";

/**
 * Per-type part of the create data for `notes` workspaces
 */
type NotesPerTypeDataToCreate = z.output<typeof WorkspacesNotesToCreateSchema>;

/**
 * Build the `notes` workspace per-type part of the duplicate create data
 *
 * @description
 * The type-specific `settings` are copied as is. The notes (workspace
 * values) are sorted into their display order and their `afterId` is reset,
 * so the creation rebuilds the `afterId` chain in the same order. Each
 * note's values are full copies with their `complete` states, but with
 * fresh identity — ids, links and timestamps are `null` and get generated
 * by the server during the creation
 *
 * @param original - full original workspace to duplicate
 *
 * @return per-type part of the create data (`type`, `settings`, `values`)
 */
export default function (original: WorkspaceFull): NotesPerTypeDataToCreate {
  return {
    settings: original.settings,
    type: WORKSPACE_TYPES.NOTES,
    values: SharedNotesHelper.sortByAfterId(original.values).map((n) => ({
      afterId: null,
      canBeComplete: n.canBeComplete,
      createdAt: null,
      id: null,
      name: n.name,
      updatedAt: null,
      values: n.values.map((v) => ({
        complete: v.complete,
        createdAt: null,
        id: null,
        noteId: null,
        type: v.type,
        updatedAt: null,
        value: v.value,
      })),
      workspaceId: null,
    })),
  };
}
