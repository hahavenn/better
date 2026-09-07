import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

import { API_PREFIX } from "~~/shared/constants/endpoints.js";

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
