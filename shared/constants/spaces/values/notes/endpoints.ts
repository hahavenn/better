import type { SpaceBase } from "~~/shared/types/spaces/core";
import type { NoteBase } from "~~/shared/types/spaces/values/notes/index.js";

import { API_PREFIX } from "~~/shared/constants/endpoints.ts";

const notesApiPrefix = `/${API_PREFIX}/spaces`;

export const NOTES_ENDPOINTS = {
  COPY: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/${noteId}/copy`,
  COPY_ALL: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/copy?copyAll=true`,
  COPY_MANY: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/copy`,
  CREATE: (spaceId: SpaceBase["id"]) => `${notesApiPrefix}/${spaceId}/notes`,
  DELETE: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/${noteId}`,
  DELETE_ALL: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes?deleteAll=true`,
  DELETE_MANY: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes`,
  DUPLICATE: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/${noteId}/duplicate`,
  DUPLICATE_ALL: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/duplicate?duplicateAll=true`,
  DUPLICATE_MANY: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/duplicate`,
  MOVE: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/${noteId}/move`,
  MOVE_ALL: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/move?moveAll=true`,
  MOVE_MANY: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/move`,
  PATCH: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/${noteId}`,
  SET_CHECKLIST_ALL: (spaceId: SpaceBase["id"], enabled: boolean) =>
    `${notesApiPrefix}/${spaceId}/notes/checklist?checklistAll=true&enabled=${enabled}`,
  SET_CHECKLIST_MANY: (spaceId: SpaceBase["id"]) =>
    `${notesApiPrefix}/${spaceId}/notes/checklist`,
} as const;
