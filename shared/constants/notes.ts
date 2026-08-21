import type { WorkspaceBase } from "../types/workspaces.js";

import { API_PREFIX } from "./endpoints.js";

export const MAX_NOTE_NAME_LENGTH = 60;

const notesApiPrefix = `/${API_PREFIX}/workspaces`;

export const NOTES_ENDPOINTS = {
  CREATE: (workspaceId: WorkspaceBase["id"]) =>
    `${notesApiPrefix}/${workspaceId}/notes`,
} as const;
