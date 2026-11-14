import { defineNitroPlugin, logger } from "#imports";

import FilesService from "~~/server/services/files/index.js";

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
