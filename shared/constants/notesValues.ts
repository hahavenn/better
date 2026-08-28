import type { NoteBase } from "../types/notes.js";
import type { WorkspaceBase } from "../types/workspaces.js";

import { API_PREFIX } from "./endpoints.js";

export const NOTES_VALUES_TYPES = {
  /**
   * Note is represented as file name, that contains note
   */
  FILE: "file",
  /**
   * Note is represented as text note
   */
  TEXT: "text",
} as const;

export const NOTES_VALUES_TUPLE = [
  NOTES_VALUES_TYPES.FILE,
  NOTES_VALUES_TYPES.TEXT,
] as const;

const notesValuesApiPrefix = `/${API_PREFIX}/workspaces`;

export const NOTES_VALUES_ENDPOINTS = {
  CREATE: (workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesValuesApiPrefix}/${workspaceId}/notes/${noteId}/notes-values`,
} as const;
