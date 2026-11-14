import { join, resolve } from "node:path";
import process from "node:process";
import { FileStore } from "@tus/file-store";
import { MemoryLocker } from "@tus/server";

const ENVIRONMENT =
  process.env["NODE_ENV"] === "production"
    ? "prod"
    : process.env["NODE_ENV"] === "test"
      ? "test"
      : "dev";
const DIRECTORY = resolve(
  process.env["BETTER_FILES_DIRECTORY"] ??
    join("storage", ENVIRONMENT, "files"),
);

/**
 * Shared storage dependencies initialized once per module instance.
 *
 * @description
 * All storage operations and the tus server use these same instances. Keeping
 * the locker here coordinates writes, publication and cancellation within one
 * Node process. The directory is selected when the module is first imported.
 */
const STORAGE_CONTEXT = {
  directory: DIRECTORY,
  store: new FileStore({
    directory: DIRECTORY,
  }),
  locker: new MemoryLocker(),
};
export default STORAGE_CONTEXT;
