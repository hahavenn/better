import { Buffer } from "node:buffer";
import { constants } from "node:fs";
import { appendFile } from "node:fs/promises";

import type { LogCategory } from "~~/shared/types/admin.js";

import logContext from "./__logContext.js";
import logPath from "./__logPath.js";
import maintain from "./__maintain.js";
import serialize from "./__serialize.js";

/**
 * Append a complete JSON line to the latest part of its UTC day.
 *
 * @description
 * Reserve space and select the next suffix inside the shared write queue.
 * Earlier parts keep stable names for readers and downloads.
 * @param category - Destination channel
 * @param line - Serialized record including the final newline
 * @param time - Record time in epoch milliseconds
 * @return Completion after the file descriptor has been closed
 */
export default function (
  category: LogCategory,
  line: string,
  time = Date.now(),
) {
  return serialize(async () => {
    const size = Buffer.byteLength(line);
    const files = await maintain(size);
    const day = new Date(time).toISOString().slice(0, 10);
    let part = 0;
    let existing = 0;
    for (const file of files) {
      if (file.category !== category || !file.name.startsWith(day)) {
        continue;
      }
      const index =
        file.name === `${day}.log` ? 0 : Number(file.name.split(".")[1]);
      if (index >= part) {
        part = index;
        existing = file.size;
      }
    }
    if (existing + size > logContext.fileLimit) {
      part += 1;
    }
    const name = part === 0 ? `${day}.log` : `${day}.${part}.log`;
    await appendFile(await logPath(category, name), line, {
      mode: 0o600,
      flag:
        constants.O_APPEND +
        constants.O_CREAT +
        constants.O_WRONLY +
        constants.O_NOFOLLOW,
    });
  });
}
