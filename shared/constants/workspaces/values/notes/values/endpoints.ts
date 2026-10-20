import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.js";
import type { NoteValueBase } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import { API_PREFIX } from "~~/shared/constants/endpoints.ts";

const notesValuesApiPrefix = `/${API_PREFIX}/workspaces`;

export const NOTES_VALUES_ENDPOINTS = {
  COPY: (
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values/${noteValueId}/copy`,
  CREATE: (workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values`,
  DELETE: (
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values/${noteValueId}`,
  DUPLICATE: (
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values/${noteValueId}/duplicate`,
  MOVE: (
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values/${noteValueId}/move`,
  PATCH: (
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values/${noteValueId}`,
} as const;
