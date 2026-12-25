import type { LogEntriesResponse } from "~~/shared/apiResponses/admin/diagnostics.js";
import type { AdminInput } from "~~/shared/types/admin.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import adminResult from "~~/server/utils/adminResult.js";
import LogStorage from "~~/server/utils/logger/logStorage/index.js";

/**
 * Derive a summary without shortening the expanded record.
 *
 * @param line - JSON line, possibly incomplete after an interrupted write
 * @return Full entry with a UTC timestamp when available
 */
function parseLine(line: string) {
  let time: string | null = null;
  let message = line;
  let details = line;
  try {
    const record = JSON.parse(line);
    if (typeof record.time === "number") {
      time = new Date(record.time).toISOString();
    }
    if (
      typeof record.time === "string" &&
      ISO_DATETIME_REGEX.test(record.time)
    ) {
      time = new Date(record.time).toISOString();
    }
    const value =
      record.fatalObject?.value ??
      record.msg ??
      record.data?.message ??
      record.data;
    if (typeof value === "string") {
      message = value;
    } else if (value !== null && value !== undefined) {
      message = JSON.stringify(value);
    }
    // Keep large records in their original compact form.
    if (line.length <= 65_536) {
      details = JSON.stringify(record, null, 2);
    }
  } catch {
    // Preserve malformed records for troubleshooting.
  }
  return {
    time,
    message: message.slice(0, 200),
    details,
  };
}

/**
 * Read every record up to the snapshot boundary and release the handle.
 *
 * @param input - Validated category and dated file name
 * @return Complete file in reverse write order
 */
export default function (input: AdminInput<"logFile">) {
  return adminResult(async () => {
    const { handle, size } = await LogStorage.serialize(() =>
      LogStorage.openLog(input),
    );
    const items: LogEntriesResponse["items"] = [];
    try {
      if (size > 0) {
        for await (const line of handle.readLines({
          end: size - 1,
          autoClose: false,
        })) {
          if (line.length > 0) {
            items.push(parseLine(line));
          }
        }
      }
      return {
        items: items.reverse(),
      };
    } finally {
      await handle.close();
    }
  });
}
