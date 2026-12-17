import { defineNitroPlugin, logger, useRuntimeConfig } from "#imports";

import UserIdSchema from "~~/shared/schemas/users/_id.js";

import UsersService from "~~/server/services/users/index.js";

/**
 * Assign the configured existing account to the administrator group on startup.
 *
 * @description
 * Private configuration identifies an account, never credentials. Startup
 * awaits this idempotent operation; no timer or background retry is retained.
 * Missing or invalid configuration never grants privileges. Removing the
 * setting does not revoke persisted membership.
 */
export default defineNitroPlugin(async () => {
  const configuredUserId = useRuntimeConfig().adminUserId;
  if (!configuredUserId) {
    return;
  }
  const parsed = UserIdSchema.safeParse(configuredUserId);
  if (!parsed.success) {
    logger(
      "Administrator bootstrap skipped: invalid account UUID configuration",
    );
    return;
  }
  const result = await UsersService.assignAdminGroup(parsed.data);
  if (result.error) {
    logger("Administrator bootstrap failed: membership could not be persisted");
    return;
  }
  if (!result.data) {
    logger(
      "Administrator bootstrap skipped: configured account does not exist",
    );
  }
});
