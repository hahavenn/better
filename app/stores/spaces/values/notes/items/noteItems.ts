import { defineStore } from "pinia";

import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
import type { NoteItemsCopyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/copy.js";
import type { NoteItemsCopyManyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/copyMany.js";
import type { NoteItemsCreateResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/create.js";
import type { NoteItemsDuplicateResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/duplicate.js";
import type { NoteItemsDuplicateManyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/duplicateMany.js";
import type { NoteItemsMoveResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/move.js";
import type { NoteItemsMoveManyResponse } from "~~/shared/apiResponses/spaces/values/notes/items/noteItems/moveMany.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { NoteBase } from "~~/shared/types/spaces/values/notes/index.js";
import type {
  NoteItemBase,
  NoteItemDataToCopy,
  NoteItemDataToCopyMany,
  NoteItemDataToCreate,
  NoteItemDataToMove,
  NoteItemDataToMoveMany,
  NoteItemDataToUpdate,
  NoteItemIdsToDelete,
  NoteItemIdsToDuplicate,
} from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { NOTE_ITEMS_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/endpoints.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

const useNoteItemsStore = defineStore("noteItems", () => {
  const request = useSafeFetch();

  /**
   * Copy a note item to another note.
   *
   * @param spaceId - Source space id
   * @param noteId - Source note id
   * @param noteItemId - Source item id
   * @param target - Destination space and note ids
   * @param options - Error reaction of the request
   */
  function copy(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
    target: NoteItemDataToCopy,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NoteItemsCopyResponse>(
      NOTE_ITEMS_ENDPOINTS.COPY(spaceId, noteId, noteItemId),
      {
        body: target,
        method: "POST",
      },
      options,
    );
  }

  /** Copy selected note items to another note atomically. */
  function copyMany(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    data: NoteItemDataToCopyMany,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NoteItemsCopyManyResponse>(
      NOTE_ITEMS_ENDPOINTS.COPY_MANY(spaceId, noteId),
      {
        body: data,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Create note items with given data for note by id.
   * Returns creation result - which note items were created successfully
   *
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note the items belong to
   * @param noteItemsToCreate - Note items to create
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function create(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemsToCreate: NoteItemDataToCreate[],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NoteItemsCreateResponse>(
      NOTE_ITEMS_ENDPOINTS.CREATE(spaceId, noteId),
      {
        body: noteItemsToCreate,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Update note item by id with given data
   *
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note the item belongs to
   * @param noteItemId - id of the note item to update
   * @param noteItemToUpdate - Data to update the note item with
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function update(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
    noteItemToUpdate: NoteItemDataToUpdate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTE_ITEMS_ENDPOINTS.PATCH(spaceId, noteId, noteItemId),
      {
        body: noteItemToUpdate,
        method: "PATCH",
      },
      options,
    );
  }

  /**
   * Duplicate note item by id in the same note
   *
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note the item belongs to
   * @param noteItemId - id of the note item to duplicate
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function duplicate(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NoteItemsDuplicateResponse>(
      NOTE_ITEMS_ENDPOINTS.DUPLICATE(spaceId, noteId, noteItemId),
      {
        method: "POST",
      },
      options,
    );
  }

  /** Duplicate selected note items in their source note atomically. */
  function duplicateMany(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemIds: NoteItemIdsToDuplicate,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NoteItemsDuplicateManyResponse>(
      NOTE_ITEMS_ENDPOINTS.DUPLICATE_MANY(spaceId, noteId),
      {
        body: noteItemIds,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Move a note item to another or a newly created note.
   *
   * @param spaceId - Source space id
   * @param noteId - Source note id
   * @param noteItemId - Source item id
   * @param target - Destination space and optional note id
   * @param options - Error reaction of the request
   */
  function move(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
    target: NoteItemDataToMove,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NoteItemsMoveResponse>(
      NOTE_ITEMS_ENDPOINTS.MOVE(spaceId, noteId, noteItemId),
      {
        body: target,
        method: "POST",
      },
      options,
    );
  }

  /** Move selected note items to another note atomically. */
  function moveMany(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    data: NoteItemDataToMoveMany,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request<NoteItemsMoveManyResponse>(
      NOTE_ITEMS_ENDPOINTS.MOVE_MANY(spaceId, noteId),
      {
        body: data,
        method: "POST",
      },
      options,
    );
  }

  /**
   * Delete note item by id
   *
   * @param spaceId - id of the space the note belongs to
   * @param noteId - id of the note the item belongs to
   * @param noteItemId - id of the note item to delete
   * @param options - Error reaction of the request (see `SafeFetchOnError`)
   */
  function remove(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTE_ITEMS_ENDPOINTS.DELETE(spaceId, noteId, noteItemId),
      {
        method: "DELETE",
      },
      options,
    );
  }

  /** Delete selected note items atomically. */
  function removeMany(
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemIds: NoteItemIdsToDelete,
    options?: {
      onError?: SafeFetchOnError;
    },
  ) {
    return request(
      NOTE_ITEMS_ENDPOINTS.DELETE_MANY(spaceId, noteId),
      {
        body: noteItemIds,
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
    update,
  };
});

export default useNoteItemsStore;
