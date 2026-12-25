import adminResult from "~~/server/utils/adminResult.js";
import LogStorage from "~~/server/utils/logger/logStorage/index.js";

/**
 * Collect the file list independently of entry previews.
 *
 * @return Current metadata for every managed category
 */
export default function () {
  return adminResult(async () => ({
    files: await LogStorage.serialize(LogStorage.inventory),
  }));
}
