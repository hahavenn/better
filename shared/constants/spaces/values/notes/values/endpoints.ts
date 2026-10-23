import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { NoteBase } from "~~/shared/types/spaces/values/notes/index.js";
import type { NoteValueBase } from "~~/shared/types/spaces/values/notes/values/notesValues.js";

import { API_PREFIX } from "~~/shared/constants/endpoints.ts";

const notesValuesApiPrefix = `/${API_PREFIX}/spaces`;

export const NOTES_VALUES_ENDPOINTS = {
  COPY: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${spaceId}/notes/${noteId}/notes-values/${noteValueId}/copy`,
  CREATE: (spaceId: SpaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesValuesApiPrefix}/${spaceId}/notes/${noteId}/notes-values`,
  DELETE: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${spaceId}/notes/${noteId}/notes-values/${noteValueId}`,
  DUPLICATE: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${spaceId}/notes/${noteId}/notes-values/${noteValueId}/duplicate`,
  MOVE: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${spaceId}/notes/${noteId}/notes-values/${noteValueId}/move`,
  PATCH: (
    spaceId: SpaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${spaceId}/notes/${noteId}/notes-values/${noteValueId}`,
} as const;
