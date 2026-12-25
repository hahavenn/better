import type { AdminInput } from "~~/shared/types/admin.js";

import adminResult from "~~/server/utils/adminResult.js";
import LogStorage from "~~/server/utils/logger/logStorage/index.js";

/**
 * Stream a fixed snapshot even when the active file keeps growing.
 *
 * @param input - Selected category and file
 * @return Stream owning the opened file handle
 */
export default function (input: AdminInput<"logFile">) {
  return adminResult(() =>
    LogStorage.serialize(async () => {
      const { handle, size } = await LogStorage.openLog(input);
      return {
        name: `${input.category}-${input.file}`,
        stream: handle.createReadStream({
          end: Math.max(0, size - 1),
        }),
      };
    }),
  );
}
