import type { SpaceBase } from "~~/shared/types/spaces/core.js";

import { API_PREFIX } from "~~/shared/constants/endpoints.js";

const spacesApiPrefix = `/${API_PREFIX}/spaces`;
export const SPACES_ENDPOINTS = {
  CREATE: `${spacesApiPrefix}`,
  DELETE: (spaceId: SpaceBase["id"]) => `${spacesApiPrefix}/${spaceId}`,
  DELETION_PROTECTION: (spaceId: SpaceBase["id"]) =>
    `${spacesApiPrefix}/${spaceId}/deletion-protection`,
  DUPLICATE: (spaceId: SpaceBase["id"]) =>
    `${spacesApiPrefix}/${spaceId}/duplicate`,
  GET: `${spacesApiPrefix}`,
  GET_FULL: (spaceId: SpaceBase["id"]) => `${spacesApiPrefix}/${spaceId}`,
  PATCH: (spaceId: SpaceBase["id"]) => `${spacesApiPrefix}/${spaceId}`,
} as const;
