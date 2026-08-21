import type { WorkspaceBase } from "../types/workspaces.js";

import { API_PREFIX } from "./endpoints.js";

export const MAX_WORKSPACE_DESCRIPTION = 200;

export const MAX_WORKSPACE_NAME = 100;

export const WORKSPACE_TYPES = {
  /**
   * Plain notes
   */
  NOTES: "notes",
} as const;

export const WORKSPACE_TYPES_TUPLE = [
  WORKSPACE_TYPES.NOTES,
] as const;

const workspacesApiPrefix = `/${API_PREFIX}/workspaces`;
export const WORKSPACES_ENDPOINTS = {
  CREATE: `${workspacesApiPrefix}`,
  DELETE: (workspaceId: WorkspaceBase["id"]) =>
    `${workspacesApiPrefix}/${workspaceId}`,
  GET: `${workspacesApiPrefix}`,
  GET_FULL: (workspaceId: WorkspaceBase["id"]) =>
    `${workspacesApiPrefix}/${workspaceId}`,
  PATCH: (workspaceId: WorkspaceBase["id"]) =>
    `${workspacesApiPrefix}/${workspaceId}`,
} as const;
