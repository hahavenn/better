import { defineNitroPlugin, logger } from "#imports";

import FilesService from "~~/server/services/files/index.js";

/**
 * Reconcile resumable uploads and originals throughout the server lifetime.
 *
 * @description
 * Interrupted transfers expire and database cascades can leave bytes on disk.
 * Run cleanup every minute so expired uploads and unreferenced originals are
 * collected without requiring a user request. Keep passes from overlapping
 * and stop the timer on shutdown.
 */
export default defineNitroPlugin((nitro) => {
  let running = false;
  const cleanup = () => {
    if (running) {
      return;
    }
    running = true;
    return FilesService.cleanup()
      .then((result) => {
        if (result.error) {
          logger("File cleanup deferred after an infrastructure error");
        }
      })
      .catch(() => {
        logger("File cleanup deferred after an infrastructure error");
      })
      .finally(() => {
        running = false;
      });
  };
  const timer = setInterval(cleanup, 60_000);
  timer.unref();
  nitro.hooks.hook("close", () => {
    clearInterval(timer);
  });
});
