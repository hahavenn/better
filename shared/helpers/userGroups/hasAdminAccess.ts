import type { UserGroupId } from "../../types/userGroups.js";

import { ADMIN_ACCESS_GROUP_IDS } from "../../constants/userGroups.js";

/**
 * Check membership against the shared administrative access policy.
 *
 * @param groupIds - Current user's group identifiers
 * @return Whether at least one group permits access to administration
 */
export default function (groupIds: readonly UserGroupId[]) {
  return groupIds.some((id) => ADMIN_ACCESS_GROUP_IDS.includes(id));
}
