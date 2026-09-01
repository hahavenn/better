import { defineStore } from "pinia";

import type { SafeFetchResult } from "~/utils/fetch/safeFetch.js";
import type { NotesCreateResponse } from "~~/shared/apiResponses/notes/create.js";
import type {
  NoteBase,
  NoteDataToCreate,
  NoteDataToUpdate,
} from "~~/shared/types/notes.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces.js";

import { NOTES_ENDPOINTS } from "~~/shared/constants/notes.js";

import safeFetch from "~/utils/fetch/safeFetch.js";

const useNotesStore = defineStore("notes", () => {
  /**
   * Create notes with given data for workspace by id.
   * Returns creation result - which notes were created successfully
   */
  function create(
    workspaceId: WorkspaceBase["id"],
    notesToCreate: NoteDataToCreate[],
  ): Promise<SafeFetchResult<NotesCreateResponse>> {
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
  ): Promise<SafeFetchResult<null>> {
    return safeFetch<null>(NOTES_ENDPOINTS.PATCH(workspaceId, noteId), {
      body: noteToUpdate,
      method: "PATCH",
    });
  }

  /**
   * Delete note by id with all related note's data
   */
  function remove(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
  ): Promise<SafeFetchResult<null>> {
    return safeFetch<null>(NOTES_ENDPOINTS.DELETE(workspaceId, noteId), {
      method: "DELETE",
    });
  }

  return {
    create,
    remove,
    update,
  };
});

export default useNotesStore;
