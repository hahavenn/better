import { defineStore } from "pinia";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
import type { NotesCopyResponse } from "~~/shared/apiResponses/workspaces/values/notes/copy.js";
import type { NotesCopyManyResponse } from "~~/shared/apiResponses/workspaces/values/notes/copyMany.js";
import type { NotesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/create.js";
import type { NotesDuplicateResponse } from "~~/shared/apiResponses/workspaces/values/notes/duplicate.js";
import type { NotesDuplicateManyResponse } from "~~/shared/apiResponses/workspaces/values/notes/duplicateMany.js";
import type { NotesMoveResponse } from "~~/shared/apiResponses/workspaces/values/notes/move.js";
import type { NotesMoveManyResponse } from "~~/shared/apiResponses/workspaces/values/notes/moveMany.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type {
  NoteBase,
  NoteDataToCopyMany,
  NoteDataToCreate,
  NoteDataToMoveMany,
  NoteDataToSetChecklistMany,
  NoteDataToUpdate,
  NoteIdsToDelete,
  NoteIdsToDuplicate,
} from "~~/shared/types/workspaces/values/notes/index.ts";

import { NOTES_ENDPOINTS } from "~~/shared/constants/workspaces/values/notes/endpoints.ts";

import useSafeFetch from "~/composables/useSafeFetch.ts";

const useNotesStore = defineStore("notes", () => {
  const request = useSafeFetch();

  /**
   * Copy a note to another workspace.
   *
   * @param workspaceId - Source workspace id
   * @param noteId - Source note id
   * @param targetWorkspaceId - Target workspace id
   * @param options - Error reaction of the request
   */
  function copy(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    targetWorkspaceId: WorkspaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesCopyResponse>(
      NOTES_ENDPOINTS.COPY(workspaceId, noteId),
      {
        body: {
          targetWorkspaceId,
        },
        method: "POST",
      },
      options,
    );
  }

  /**
   * Copy selected notes to another workspace in one atomic request.
   *
   * @param workspaceId - Source workspace id
   * @param noteIds - Unique ids of notes to copy
   * @param targetWorkspaceId - Target workspace id
   * @param options - Error reaction of the request
   */
  function copyMany(
    workspaceId: WorkspaceBase["id"],
    noteIds: NoteDataToCopyMany["noteIds"],
    targetWorkspaceId: WorkspaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesCopyManyResponse>(
      NOTES_ENDPOINTS.COPY_MANY(workspaceId),
      {
        body: {
          noteIds,
          targetWorkspaceId,
        },
        method: "POST",
      },
      options,
    );
  }

  /**
   * Create notes with given data for workspace by id.
   * Returns creation result - which notes were created successfully
   *
   * @param workspaceId - id of the workspace the notes belong to
   * @param notesToCreate - Notes to create
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function create(
    workspaceId: WorkspaceBase["id"],
    notesToCreate: NoteDataToCreate[],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesCreateResponse>(
      NOTES_ENDPOINTS.CREATE(workspaceId),
      {
        body: notesToCreate,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Update note by id with given data
   *
   * @param workspaceId - id of the workspace the note belongs to
   * @param noteId - id of the note to update
   * @param noteToUpdate - Data to update the note with
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function update(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteToUpdate: NoteDataToUpdate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.PATCH(workspaceId, noteId),
      {
        body: noteToUpdate,
        method: "PATCH",
      },
      options,
    );
  }

  /**
   * Duplicate note by id in the same workspace
   *
   * @param workspaceId - id of the workspace the note belongs to
   * @param noteId - id of the note to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function duplicate(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesDuplicateResponse>(
      NOTES_ENDPOINTS.DUPLICATE(workspaceId, noteId),
      {
        method: "POST",
      },
      options,
    );
  }

  /**
   * Duplicate selected notes in one atomic request.
   *
   * @param workspaceId - Id of the workspace the notes belong to
   * @param noteIds - Unique ids of notes to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function duplicateMany(
    workspaceId: WorkspaceBase["id"],
    noteIds: NoteIdsToDuplicate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesDuplicateManyResponse>(
      NOTES_ENDPOINTS.DUPLICATE_MANY(workspaceId),
      {
        body: noteIds,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Move a note to another workspace.
   *
   * @param workspaceId - Source workspace id
   * @param noteId - Note id to move
   * @param targetWorkspaceId - Target workspace id
   * @param options - Error reaction of the request
   */
  function move(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    targetWorkspaceId: WorkspaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesMoveResponse>(
      NOTES_ENDPOINTS.MOVE(workspaceId, noteId),
      {
        body: {
          targetWorkspaceId,
        },
        method: "POST",
      },
      options,
    );
  }

  /**
   * Move selected notes to another workspace in one atomic request.
   *
   * @param workspaceId - Source workspace id
   * @param noteIds - Unique ids of notes to move
   * @param targetWorkspaceId - Target workspace id
   * @param options - Error reaction of the request
   */
  function moveMany(
    workspaceId: WorkspaceBase["id"],
    noteIds: NoteDataToMoveMany["noteIds"],
    targetWorkspaceId: WorkspaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesMoveManyResponse>(
      NOTES_ENDPOINTS.MOVE_MANY(workspaceId),
      {
        body: {
          noteIds,
          targetWorkspaceId,
        },
        method: "POST",
      },
      options,
    );
  }

  /**
   * Set checklist mode for selected notes in one atomic request.
   *
   * @param workspaceId - Workspace containing the notes
   * @param updates - Unique per-note checklist targets
   * @param options - Error reaction of the request
   */
  function setChecklistMany(
    workspaceId: WorkspaceBase["id"],
    updates: NoteDataToSetChecklistMany,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.SET_CHECKLIST_MANY(workspaceId),
      {
        body: updates,
        method: "PATCH",
      },
      options,
    );
  }

  /**
   * Delete note by id with all related note's data
   *
   * @param workspaceId - id of the workspace the note belongs to
   * @param noteId - id of the note to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function remove(
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.DELETE(workspaceId, noteId),
      {
        method: "DELETE",
      },
      options,
    );
  }

  /**
   * Delete selected notes in one atomic request.
   *
   * @param workspaceId - Id of the workspace the notes belong to
   * @param noteIds - Unique ids of notes to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function removeMany(
    workspaceId: WorkspaceBase["id"],
    noteIds: NoteIdsToDelete,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.DELETE_MANY(workspaceId),
      {
        body: noteIds,
        method: "DELETE",
      },
      options,
    );
  }

  return {
    copy,
    copyMany,
    create,
    duplicate,
    duplicateMany,
    move,
    moveMany,
    remove,
    removeMany,
    setChecklistMany,
    update,
  };
});

export default useNotesStore;
