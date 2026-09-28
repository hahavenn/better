import { defineStore } from "pinia";

import type { NotesValuesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/create.js";
import type { NotesValuesDuplicateResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/duplicate.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.ts";
import type {
  NoteValueBase,
  NoteValueDataToCreate,
  NoteValueDataToUpdate,
} from "~~/shared/types/workspaces/values/notes/values/notesValues.ts";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/values/endpoints.js";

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
  ) {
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
  ) {
    return safeFetch(
      NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
      {
        body: noteValueToUpdate,
        method: "PATCH",
      },
    );
  }

  /**
   * Duplicate note value by id in the same note
   */
  function duplicate(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) {
    return safeFetch<NotesValuesDuplicateResponse>(
      NOTES_VALUES_ENDPOINTS.DUPLICATE(workspaceId, noteId, noteValueId),
      {
        method: "POST",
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
  ) {
    return safeFetch(
      NOTES_VALUES_ENDPOINTS.DELETE(workspaceId, noteId, noteValueId),
      {
        method: "DELETE",
      },
    );
  }

  return {
    create,
    duplicate,
    remove,
    update,
  };
});

export default useNotesValuesStore;
