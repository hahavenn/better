import { defineStore } from "pinia";

import type { SafeFetchResult } from "~/utils/fetch/safeFetch.js";
import type { NotesValuesCreateResponse } from "~~/shared/apiResponses/notesValues/create.js";
import type { NoteBase } from "~~/shared/types/notes.js";
import type {
  NoteValueBase,
  NoteValueDataToCreate,
  NoteValueDataToUpdate,
} from "~~/shared/types/notesValues.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces.js";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/notesValues.js";

import safeFetch from "~/utils/fetch/safeFetch.js";

const useNotesValuesStore = defineStore("notesValues", () => {
  /**
   * Create notes values with given data for note by id.
   * Returns creation result - which notes values were created successfully
   */
  function create(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    notesValuesToCreate: NoteValueDataToCreate[],
  ): Promise<SafeFetchResult<NotesValuesCreateResponse>> {
    return safeFetch<NotesValuesCreateResponse>(
      NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
      {
        body: notesValuesToCreate,
        method: "POST",
      },
    );
  }

  /**
   * Update note value by id with given data
   */
  function update(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    noteValueToUpdate: NoteValueDataToUpdate,
  ): Promise<SafeFetchResult<null>> {
    return safeFetch<null>(
      NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
      {
        body: noteValueToUpdate,
        method: "PATCH",
      },
    );
  }

  /**
   * Delete note value by id
   */
  function remove(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ): Promise<SafeFetchResult<null>> {
    return safeFetch<null>(
      NOTES_VALUES_ENDPOINTS.DELETE(workspaceId, noteId, noteValueId),
      {
        method: "DELETE",
      },
    );
  }

  return {
    create,
    remove,
    update,
  };
});

export default useNotesValuesStore;
