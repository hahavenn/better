import { defineNitroPlugin, logger } from "#imports";

import UserProfilesService from "~~/server/services/userProfiles/index.js";

/**
 * Release private avatar bytes after replacement, removal or account deletion.
 *
 * @description
 * The server owns one non-overlapping reconciliation timer. Publication protects
 * active writes and a grace period covers interrupted operations. Shutdown
 * stops scheduling; the currently running bounded pass may settle normally.
 */
export default defineNitroPlugin((nitro) => {
  let pending: Promise<void> | null = null;
  const timer = setInterval(() => {
    if (pending) {
      return;
    }
    pending = UserProfilesService.cleanupAvatars()
      .then((result) => {
        if (result.error) {
          logger("Avatar cleanup deferred");
        }
      })
      .catch(() => {
        logger("Avatar cleanup deferred");
      })
      .finally(() => {
        pending = null;
      });
  }, 60_000);
  timer.unref();
  nitro.hooks.hook("close", async () => {
    clearInterval(timer);
    await pending;
  });
});
