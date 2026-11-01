import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { NoteBase } from "~~/shared/types/spaces/values/notes/index.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { API_PREFIX } from "~~/shared/constants/endpoints.ts";

const noteItemsApiPrefix = `/${API_PREFIX}/spaces`;

export const NOTE_ITEMS_ENDPOINTS = {
  COPY: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
  ) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items/${noteItemId}/copy`,
  COPY_MANY: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items/copy`,
  CREATE: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items`,
  DELETE: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
  ) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items/${noteItemId}`,
  DELETE_MANY: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items`,
  DUPLICATE: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
  ) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items/${noteItemId}/duplicate`,
  DUPLICATE_MANY: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items/duplicate`,
  MOVE: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
  ) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items/${noteItemId}/move`,
  MOVE_MANY: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items/move`,
  PATCH: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteItemId: NoteItemBase["id"],
  ) =>
    `${noteItemsApiPrefix}/${spaceId}/notes/${noteId}/note-items/${noteItemId}`,
} as const;
