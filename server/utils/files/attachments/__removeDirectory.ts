import { rm } from "node:fs/promises";

import context from "./__attachmentContext.js";

/**
 * Remove a private directory after its parent deletion was committed.
 *
 * @param namespace - Server-owned storage namespace
 * @param id - Deleted parent UUID
 * @return Completion of immediate reclamation
 */
export default function (namespace: string, id: string) {
  return rm(context.path(namespace, id), {
    recursive: true,
    force: true,
  });
}
