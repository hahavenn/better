import { defineNitroPlugin, logger } from "#imports";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

/**
 * Reconcile private report attachments throughout the server lifetime.
 *
 * @description
 * Deleted reports and failed publication attempts can leave originals on disk.
 * Run cleanup every minute so these bytes are collected without requiring a
 * user request. Keep passes from overlapping and stop the timer on shutdown.
 */
export default defineNitroPlugin((nitro) => {
  let running = false;
  const cleanup = () => {
    if (running) {
      return;
    }
    running = true;
    return ErrorReportsService.cleanup()
      .then((result) => {
        if (result.error) {
          logger(
            "Report attachment cleanup deferred after an infrastructure error",
          );
        }
      })
      .catch(() => {
        logger(
          "Report attachment cleanup deferred after an infrastructure error",
        );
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
