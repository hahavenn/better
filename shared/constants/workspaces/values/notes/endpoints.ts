import type { WorkspaceBase } from "~~/shared/types/workspaces/core.ts";
import type { NoteBase } from "~~/shared/types/workspaces/values/notes/index.js";

import { API_PREFIX } from "~~/shared/constants/endpoints.ts";

const notesApiPrefix = `/${API_PREFIX}/workspaces`;

export const NOTES_ENDPOINTS = {
  COPY: (workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/${noteId}/copy`,
  COPY_ALL: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/copy?copyAll=true`,
  COPY_MANY: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/copy`,
  CREATE: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes`,
  DELETE: (workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/${noteId}`,
  DELETE_ALL: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes?deleteAll=true`,
  DELETE_MANY: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes`,
  DUPLICATE: (workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/${noteId}/duplicate`,
  DUPLICATE_ALL: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/duplicate?duplicateAll=true`,
  DUPLICATE_MANY: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/duplicate`,
  MOVE: (workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/${noteId}/move`,
  MOVE_ALL: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/move?moveAll=true`,
  MOVE_MANY: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/move`,
  PATCH: (workspaceId: WorkspaceBase["id"], noteId: NoteBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/${noteId}`,
  SET_CHECKLIST_ALL: (workspaceId: WorkspaceBase["id"], enabled: boolean) =>
    `${notesApiPrefix}/${workspaceId}/notes/checklist?checklistAll=true&enabled=${enabled}`,
  SET_CHECKLIST_MANY: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes/checklist`,
} as const;
