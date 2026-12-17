import type { UserGroupId } from "../types/userGroups.js";

export const USER_GROUP_IDS = {
  ADMIN: "bcb6aa0e-a974-40ca-bfbc-c363830c27ba",
} as const satisfies Record<string, UserGroupId>;

export const ADMIN_ACCESS_GROUP_IDS: readonly UserGroupId[] = [
  USER_GROUP_IDS.ADMIN,
];

export const ADMIN_ENDPOINTS = {
  ACCESS: "/api/admin/access",
} as const;
