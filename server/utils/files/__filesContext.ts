import { join, resolve } from "node:path";
import process from "node:process";

const ENVIRONMENT =
  process.env["NODE_ENV"] === "production"
    ? "prod"
    : process.env["NODE_ENV"] === "test"
      ? "test"
      : "dev";

/**
 * Shared private root for resumable originals and one-shot attachments.
 *
 * @description
 * Resolve configuration once per module instance without initializing any
 * transfer implementation. Relative overrides use the process working directory.
 */
const FILES_DIRECTORY = resolve(
  process.env["BETTER_FILES_DIRECTORY"] ??
    join("storage", ENVIRONMENT, "files"),
);
const FILES_CONTEXT = {
  directory: FILES_DIRECTORY,
};
export default FILES_CONTEXT;
