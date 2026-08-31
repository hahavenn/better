import type { NoteBase } from "../types/notes.js";
import type { NoteValueBase } from "../types/notesValues.js";
import type { WorkspaceBase } from "../types/workspaces.js";

import { API_PREFIX } from "./endpoints.js";

export const NOTES_VALUES_TYPES = {
  /**
   * Note is represented as text note
   */
  TEXT: "text",
} as const;

export const NOTES_VALUES_TUPLE = [
  NOTES_VALUES_TYPES.TEXT,
] as const;

const notesValuesApiPrefix = `/${API_PREFIX}/workspaces`;

export const NOTES_VALUES_ENDPOINTS = {
  CREATE: (workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values`,
  DELETE: (
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values/${noteValueId}`,
  PATCH: (
    workspaceId: WorkspaceBase["id"],
    noteId: NoteBase["id"],
    noteValueId: NoteValueBase["id"],
  ) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values/${noteValueId}`,
} as const;
