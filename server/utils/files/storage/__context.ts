import { FileStore } from "@tus/file-store";
import { MemoryLocker } from "@tus/server";

import __filesContext from "~~/server/utils/files/__filesContext.js";

/**
 * Shared storage dependencies initialized once per module instance.
 *
 * @description
 * All storage operations and the tus server use these same instances. Keeping
 * the locker here coordinates writes, publication and cancellation within one
 * Node process. The private root comes from the shared directory configuration.
 */
const STORAGE_CONTEXT = {
  directory: __filesContext.directory,
  store: new FileStore({
    directory: __filesContext.directory,
  }),
  locker: new MemoryLocker(),
};
export default STORAGE_CONTEXT;
