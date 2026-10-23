import { defineStore } from "pinia";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
import type { NotesValuesCopyResponse } from "~~/shared/apiResponses/spaces/values/notes/values/notesValues/copy.js";
import type { NotesValuesCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/values/notesValues/create.js";
import type { NotesValuesDuplicateResponse } from "~~/shared/apiResponses/spaces/values/notes/values/notesValues/duplicate.js";
import type { NotesValuesMoveResponse } from "~~/shared/apiResponses/spaces/values/notes/values/notesValues/move.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { NoteBase } from "~~/shared/types/spaces/values/notes";
import type {
  NoteValueBase,
  NoteValueDataToCopy,
  NoteValueDataToCreate,
  NoteValueDataToMove,
  NoteValueDataToUpdate,
} from "~~/shared/types/spaces/values/notes/values/notesValues";

import { NOTES_VALUES_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/values/endpoints.js";

import useSafeFetch from "~/composables/useSafeFetch.ts";

const useNotesValuesStore = defineStore("notesValues", () => {
  const request = useSafeFetch();

  /**
   * Copy a note value to another note.
   *
   * @param spaceId - Source space id
   * @param noteId - Source note id
   * @param noteValueId - Source value id
   * @param target - Destination space and note ids
   * @param options - Error reaction of the request
   */
  function copy(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    target: NoteValueDataToCopy,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesValuesCopyResponse>(
      NOTES_VALUES_ENDPOINTS.COPY(spaceId, noteId, noteValueId),
      {
        body: target,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Create notes values with given data for note by id.
   * Returns creation result - which notes values were created successfully
   *
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note the values belong to
   * @param notesValuesToCreate - Note values to create
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function create(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    notesValuesToCreate: NoteValueDataToCreate[],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesValuesCreateResponse>(
      NOTES_VALUES_ENDPOINTS.CREATE(spaceId, noteId),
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
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note the value belongs to
   * @param noteValueId - id of the note value to update
   * @param noteValueToUpdate - Data to update the note value with
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function update(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    noteValueToUpdate: NoteValueDataToUpdate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_VALUES_ENDPOINTS.PATCH(spaceId, noteId, noteValueId),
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
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note the value belongs to
   * @param noteValueId - id of the note value to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function duplicate(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesValuesDuplicateResponse>(
      NOTES_VALUES_ENDPOINTS.DUPLICATE(spaceId, noteId, noteValueId),
      {
        method: "POST",
      },
      options,
    );
  }

  /**
   * Move a note value to another or a newly created note.
   *
   * @param spaceId - Source space id
   * @param noteId - Source note id
   * @param noteValueId - Source value id
   * @param target - Destination space and optional note id
   * @param options - Error reaction of the request
   */
  function move(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    target: NoteValueDataToMove,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NotesValuesMoveResponse>(
      NOTES_VALUES_ENDPOINTS.MOVE(spaceId, noteId, noteValueId),
      {
        body: target,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Delete note value by id
   *
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note the value belongs to
   * @param noteValueId - id of the note value to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function remove(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTES_VALUES_ENDPOINTS.DELETE(spaceId, noteId, noteValueId),
      {
        method: "DELETE",
      },
      options,
    );
  }

  return {
    copy,
    create,
    duplicate,
    move,
    remove,
    update,
  };
});

export default useNotesValuesStore;
