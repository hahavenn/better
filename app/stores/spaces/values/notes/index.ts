import { defineStore } from "pinia";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
import type { NotesCopyResponse } from "~~/shared/apiResponses/spaces/values/notes/copy.js";
import type { NotesCopyManyResponse } from "~~/shared/apiResponses/spaces/values/notes/copyMany.js";
import type { NotesCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/create.js";
import type { NotesDuplicateResponse } from "~~/shared/apiResponses/spaces/values/notes/duplicate.js";
import type { NotesDuplicateManyResponse } from "~~/shared/apiResponses/spaces/values/notes/duplicateMany.js";
import type { NotesMoveResponse } from "~~/shared/apiResponses/spaces/values/notes/move.js";
import type { NotesMoveManyResponse } from "~~/shared/apiResponses/spaces/values/notes/moveMany.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type {
  NoteBase,
  NoteDataToCopyMany,
  NoteDataToCreate,
  NoteDataToMoveMany,
  NoteDataToSetChecklistMany,
  NoteDataToUpdate,
  NoteIdsToDelete,
  NoteIdsToDuplicate,
} from "~~/shared/types/spaces/values/notes";

import { NOTES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/endpoints.ts";

import useSafeFetch from "~/composables/useSafeFetch.ts";

const useNotesStore = defineStore("notes", () => {
  const request = useSafeFetch();

  /**
   * Copy a note to another space.
   *
   * @param spaceId - Source space id
   * @param noteId - Source note id
   * @param targetSpaceId - Target space id
   * @param options - Error reaction of the request
   */
  function copy(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    targetSpaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesCopyResponse>(
      NOTES_ENDPOINTS.COPY(spaceId, noteId),
      {
        body: {
          targetSpaceId,
        },
        method: "POST",
      },
      options,
    );
  }

  /**
   * Copy selected notes to another space in one atomic request.
   *
   * @param spaceId - Source space id
   * @param noteIds - Unique ids of notes to copy
   * @param targetSpaceId - Target space id
   * @param options - Error reaction of the request
   */
  function copyMany(
    spaceId: SpaceBase["id"],
    noteIds: NoteDataToCopyMany["noteIds"],
    targetSpaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesCopyManyResponse>(
      NOTES_ENDPOINTS.COPY_MANY(spaceId),
      {
        body: {
          noteIds,
          targetSpaceId,
        },
        method: "POST",
      },
      options,
    );
  }

  /**
   * Create notes with given data for space by id.
   * Returns creation result - which notes were created successfully
   *
   * @param spaceId - id of the space the notes belong to
   * @param notesToCreate - Notes to create
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function create(
    spaceId: SpaceBase["id"],
    notesToCreate: NoteDataToCreate[],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesCreateResponse>(
      NOTES_ENDPOINTS.CREATE(spaceId),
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
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note to update
   * @param noteToUpdate - Data to update the note with
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function update(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteToUpdate: NoteDataToUpdate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.PATCH(spaceId, noteId),
      {
        body: noteToUpdate,
        method: "PATCH",
      },
      options,
    );
  }

  /**
   * Duplicate note by id in the same space
   *
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function duplicate(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesDuplicateResponse>(
      NOTES_ENDPOINTS.DUPLICATE(spaceId, noteId),
      {
        method: "POST",
      },
      options,
    );
  }

  /**
   * Duplicate selected notes in one atomic request.
   *
   * @param spaceId - Id of the space the notes belong to
   * @param noteIds - Unique ids of notes to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function duplicateMany(
    spaceId: SpaceBase["id"],
    noteIds: NoteIdsToDuplicate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesDuplicateManyResponse>(
      NOTES_ENDPOINTS.DUPLICATE_MANY(spaceId),
      {
        body: noteIds,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Move a note to another space.
   *
   * @param spaceId - Source space id
   * @param noteId - Note id to move
   * @param targetSpaceId - Target space id
   * @param options - Error reaction of the request
   */
  function move(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    targetSpaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesMoveResponse>(
      NOTES_ENDPOINTS.MOVE(spaceId, noteId),
      {
        body: {
          targetSpaceId,
        },
        method: "POST",
      },
      options,
    );
  }

  /**
   * Move selected notes to another space in one atomic request.
   *
   * @param spaceId - Source space id
   * @param noteIds - Unique ids of notes to move
   * @param targetSpaceId - Target space id
   * @param options - Error reaction of the request
   */
  function moveMany(
    spaceId: SpaceBase["id"],
    noteIds: NoteDataToMoveMany["noteIds"],
    targetSpaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesMoveManyResponse>(
      NOTES_ENDPOINTS.MOVE_MANY(spaceId),
      {
        body: {
          noteIds,
          targetSpaceId,
        },
        method: "POST",
      },
      options,
    );
  }

  /**
   * Set checklist mode for selected notes in one atomic request.
   *
   * @param spaceId - Space containing the notes
   * @param updates - Unique per-note checklist targets
   * @param options - Error reaction of the request
   */
  function setChecklistMany(
    spaceId: SpaceBase["id"],
    updates: NoteDataToSetChecklistMany,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.SET_CHECKLIST_MANY(spaceId),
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
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function remove(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.DELETE(spaceId, noteId),
      {
        method: "DELETE",
      },
      options,
    );
  }

  /**
   * Delete every note in a space atomically.
   *
   * @param spaceId - Id of the space whose notes are deleted
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function removeAll(
    spaceId: SpaceBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.DELETE_ALL(spaceId),
      {
        method: "DELETE",
      },
      options,
    );
  }

  /**
   * Delete selected notes in one atomic request.
   *
   * @param spaceId - Id of the space the notes belong to
   * @param noteIds - Unique ids of notes to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function removeMany(
    spaceId: SpaceBase["id"],
    noteIds: NoteIdsToDelete,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_ENDPOINTS.DELETE_MANY(spaceId),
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
    removeAll,
    removeMany,
    setChecklistMany,
    update,
  };
});

export default useNotesStore;
