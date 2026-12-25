import { defineNitroPlugin } from "#imports";

import LogStorage from "~~/server/utils/logger/logStorage/index.js";

/**
 * Expire inactive logs at startup and hourly while the process is running.
 *
 * @description
 * Adopt legacy files before the first pass. Writes apply the same limits.
 * Stop scheduling work and drain pending writes when Nitro closes.
 */
export default defineNitroPlugin((nitro) => {
  /**
   * Schedule retention behind queued writes and report failures to stderr.
   *
   * @return Completion after the queued pass settles
   */
  const cleanup = () =>
    LogStorage.serialize(() => LogStorage.maintain()).catch(() =>
      console.error("Log maintenance failed"),
    );
  LogStorage.serialize(LogStorage.migrate).catch(() =>
    console.error("Legacy log migration incomplete"),
  );
  cleanup();
  const timer = setInterval(cleanup, 3_600_000);
  timer.unref();
  nitro.hooks.hook("close", async () => {
    clearInterval(timer);
    await LogStorage.serialize(async () => undefined);
  });
});
