import type { AdminInput } from "~~/shared/types/admin.js";

import adminResult from "~~/server/utils/adminResult.js";
import LogStorage from "~~/server/utils/logger/logStorage/index.js";

/**
 * Remove one log, a whole category or all logs after password verification.
 *
 * @param scope - Validated scope stripped of the administrator password
 * @return Number of files removed and partial failure count
 */
export default function (scope: Omit<AdminInput<"clear">, "password">) {
  return adminResult(() =>
    LogStorage.serialize(async () => {
      const files = (await LogStorage.inventory()).filter(
        (item) =>
          (scope.category === null || scope.category === item.category) &&
          (scope.file === null || item.name === scope.file),
      );
      const results = await Promise.allSettled(files.map(LogStorage.remove));
      const failed = results.filter(
        (item) => item.status === "rejected",
      ).length;
      return {
        failed,
        removed: files.length - failed,
      };
    }),
  );
}
