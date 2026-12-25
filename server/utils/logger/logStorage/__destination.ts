import { Buffer } from "node:buffer";

import type { LogCategory } from "~~/shared/types/admin.js";

import append from "./__append.js";
import logContext from "./__logContext.js";

/**
 * Supply a bounded Pino destination for one error channel.
 *
 * @param category - Pino channel
 * @return Destination that closes each append before allowing rotation
 */
export default function (category: LogCategory) {
  return {
    /**
     * Queue one record while keeping the shared byte count bounded.
     *
     * @description
     * Replace oversized records with a marker. Report saturation and write
     * failures directly to stderr to avoid recursively invoking this logger.
     * @param record - Serialized JSON line supplied by Pino
     */
    write(record: string) {
      let line = record;
      if (Buffer.byteLength(line) > logContext.fileLimit) {
        line = `${JSON.stringify({
          time: Date.now(),
          level: 50,
          msg: "Oversized error omitted",
        })}\n`;
      }
      const size = Buffer.byteLength(line);
      if (logContext.queuedBytes + size > logContext.fileLimit) {
        console.error("Log queue full; record dropped");
        return;
      }
      logContext.queuedBytes += size;
      append(category, line)
        .catch(() => console.error("Unable to write server log"))
        .finally(() => {
          logContext.queuedBytes -= size;
        });
    },
  };
}
