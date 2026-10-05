import { defineStore } from "pinia";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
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

import useSafeFetch from "~/composables/useSafeFetch.ts";

const useNotesValuesStore = defineStore("notesValues", () => {
  const request = useSafeFetch();

  /**
   * Create notes values with given data for note by id.
   * Returns creation result - which notes values were created successfully
   *
   * @param workspaceId - id of the workspace the note belongs to
   * @param noteId - id of the note the values belong to
   * @param notesValuesToCreate - Note values to create
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function create(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    notesValuesToCreate: NoteValueDataToCreate[],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesValuesCreateResponse>(
      NOTES_VALUES_ENDPOINTS.CREATE(workspaceId, noteId),
      {
        body: notesValuesToCreate,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Update note value by id with given data
   *
   * @param workspaceId - id of the workspace the note belongs to
   * @param noteId - id of the note the value belongs to
   * @param noteValueId - id of the note value to update
   * @param noteValueToUpdate - Data to update the note value with
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function update(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    noteValueToUpdate: NoteValueDataToUpdate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_VALUES_ENDPOINTS.PATCH(workspaceId, noteId, noteValueId),
      {
        body: noteValueToUpdate,
        method: "PATCH",
      },
      options,
    );
  }

  /**
   * Duplicate note value by id in the same note
   *
   * @param workspaceId - id of the workspace the note belongs to
   * @param noteId - id of the note the value belongs to
   * @param noteValueId - id of the note value to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function duplicate(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesValuesDuplicateResponse>(
      NOTES_VALUES_ENDPOINTS.DUPLICATE(workspaceId, noteId, noteValueId),
      {
        method: "POST",
      },
      options,
    );
  }

  /**
   * Delete note value by id
   *
   * @param workspaceId - id of the workspace the note belongs to
   * @param noteId - id of the note the value belongs to
   * @param noteValueId - id of the note value to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function remove(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_VALUES_ENDPOINTS.DELETE(workspaceId, noteId, noteValueId),
      {
        method: "DELETE",
      },
      options,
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
