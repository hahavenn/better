import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbUser } from "~~/server/types/user.js";
import type { SpaceDeletionProtectionUpdate } from "~~/shared/types/spaces/core.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";

import UsersService from "~~/server/services/users/index.js";

/**
 * Update deletion protection for a space.
 *
 * @description Enabling protection needs no credentials. Disabling protection
 * supplies current-password verification to the repository transaction so the
 * setting cannot change between verification and mutation.
 *
 * @param userId - Authenticated owner of the space
 * @param spaceId - Space whose protection is updated
 * @param data - Validated protection update
 */
export default async function (
  userId: DbUser["id"],
  spaceId: DbSpace["id"],
  data: SpaceDeletionProtectionUpdate,
) {
  return await SpacesRepository.updateDeletionProtection(
    spaceId,
    userId,
    data.enabled,
    new Date().toISOString(),
    data.enabled
      ? undefined
      : () => UsersService.verifyCurrentPassword(userId, data.password),
  );
}
