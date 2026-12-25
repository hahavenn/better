import { unlink } from "node:fs/promises";

import type { LogFile } from "~~/shared/apiResponses/admin/diagnostics.js";

import logPath from "./__logPath.js";

/**
 * Remove one previously inventoried file inside a serialized cleanup.
 *
 * @param file - Category and basename selected by the caller
 * @return Completion when the directory entry has been removed
 */
export default async function (file: Pick<LogFile, "category" | "name">) {
  await unlink(await logPath(file.category, file.name));
}
