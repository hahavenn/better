import { defineStore } from "pinia";

import type { NotesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/create.js";
import type { NotesDuplicateResponse } from "~~/shared/apiResponses/workspaces/values/notes/duplicate.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type {
  NoteBase,
  NoteDataToCreate,
  NoteDataToUpdate,
} from "~~/shared/types/workspaces/values/notes/index.ts";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.ts";

import safeFetch from "~/utils/fetch/safeFetch.js";

const useNotesStore = defineStore("notes", () => {
  /**
   * Create notes with given data for workspace by id.
   * Returns creation result - which notes were created successfully
   */
  function create(
    workspaceId: WorkspaceBase["id"],
    notesToCreate: NoteDataToCreate[],
  ) {
    return safeFetch<NotesCreateResponse>(NOTES_ENDPOINTS.CREATE(workspaceId), {
      body: notesToCreate,
      method: "POST",
    });
  }

  /**
   * Update note by id with given data
   */
  function update(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteToUpdate: NoteDataToUpdate,
  ) {
    return safeFetch(NOTES_ENDPOINTS.PATCH(workspaceId, noteId), {
      body: noteToUpdate,
      method: "PATCH",
    });
  }

  /**
   * Duplicate note by id in the same workspace
   */
  function duplicate(workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) {
    return safeFetch<NotesDuplicateResponse>(
      NOTES_ENDPOINTS.DUPLICATE(workspaceId, noteId),
      {
        method: "POST",
      },
    );
  }

  /**
   * Delete note by id with all related note's data
   */
  function remove(workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) {
    return safeFetch(NOTES_ENDPOINTS.DELETE(workspaceId, noteId), {
      method: "DELETE",
    });
  }

  return {
    create,
    duplicate,
    remove,
    update,
  };
});

export default useNotesStore;
