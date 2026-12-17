import type { UserGroupId } from "~~/shared/types/userGroups.js";

export type DevAssignAdminResponse = {
  groupId: UserGroupId;
  userId: string;
};
