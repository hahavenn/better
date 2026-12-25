import { unlink } from "node:fs/promises";

import inventory from "./__inventory.js";
import logPath from "./__logPath.js";

const TOTAL_LIMIT = 200_000_000;
const RETENTION = 30 * 86_400_000;

/**
 * Enforce retention across categories before appending or on an idle server.
 *
 * @param bytes - Bytes reserved for the next record, zero for scheduled passes
 * @return Retained inventory used to choose the next write destination
 */
export default async function (bytes = 0) {
  const cutoff = Date.now() - RETENTION;
  const files = await inventory();
  let total = files.reduce((sum, file) => sum + file.size, bytes);
  const expired = files.toReversed().filter((file) => {
    if (Date.parse(file.modifiedAt) > cutoff && total <= TOTAL_LIMIT) {
      return false;
    }
    total -= file.size;
    return true;
  });
  const results = await Promise.allSettled(
    expired.map(async (file) =>
      unlink(await logPath(file.category, file.name)),
    ),
  );
  const failure = results.find((item) => item.status === "rejected");
  if (failure) {
    throw failure.reason;
  }
  return files.slice(0, files.length - expired.length);
}
