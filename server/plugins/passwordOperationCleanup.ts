import { defineNitroPlugin } from "#imports";

import PasswordsService from "~~/server/services/spaces/values/passwords/index.js";

/**
 * Remove expired receipts and abandoned encrypted batches.
 *
 * @description
 * Schedule one bounded pass per minute and skip overlapping runs. Stop the
 * timer at shutdown and wait for the active transaction to finish.
 */
export default defineNitroPlugin((nitro) => {
  let pending: Promise<void> | null = null;

  const timer = setInterval(() => {
    if (!pending) {
      pending = PasswordsService.collectExpiredOperations().finally(() => {
        pending = null;
      });
    }
  }, 60_000);
  timer.unref();

  nitro.hooks.hook("close", async () => {
    clearInterval(timer);
    await pending;
  });
});
