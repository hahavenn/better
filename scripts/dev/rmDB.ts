import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";

//#region rmDB
/**
 * This script is used to remove file of database
 *
 * @description
 * When calling this script - make sure to pass argument as name of db to remove
 *
 * @example
 * ```
 * ts-node scripts/dev/rmDB.ts test,
 * ```
 */
(() => {
  const rmPath = resolve(".", `${process.argv[2]}.db`);
  // biome-ignore lint/suspicious/noConsole: console allowed in scripts
  rm(rmPath).catch(() => console.log("no file"));
})();
//#endregion rmDB
