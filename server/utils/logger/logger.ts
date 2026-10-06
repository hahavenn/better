import { resolve } from "node:path";
import process from "node:process";
import pino from "pino";

import LOG_TYPES from "../../constants/logs.js";

const LOGS_DIRECTORY = resolve(process.cwd(), "logs");

const sqliteLogger = pino(
  {
    level: "error",
    nestedKey: "fatalObject",
  },
  pino.destination({
    dest: resolve(LOGS_DIRECTORY, "sqlite.logs"),
    mkdir: true,
  }),
);
const allLogger = pino(
  {
    level: "error",
    nestedKey: "fatalObject",
  },
  pino.destination({
    dest: resolve(LOGS_DIRECTORY, "all.logs"),
    mkdir: true,
  }),
);

//#region loggerOptions
type LoggerOptions = {
  /**
   * Type of logger to use
   * @default LOG_TYPES.ALL
   * @see `/server/constants/logs`
   */
  type?: (typeof LOG_TYPES)[keyof typeof LOG_TYPES];
};
//#endregion loggerOptions

//#region logger
/**
 * Main logger for writing errors to files in the project's `logs/` directory.
 *
 * @description
 * Logs to `all.logs` when no type is specified.
 *
 * @example
 * ```typescript
 * // Log into specialized log file `sqlite.logs`
 * logger(handled.value.cause, {
 *   type: LOG_TYPES.SQLITE,
 * });
 *
 * // Log into `all.logs` file
 * logger("message to log")
 * ```
 */
export default function logger(
  /**
   * Value to log
   */
  toLog: unknown,

  options?: LoggerOptions,
) {
  // If dev-mode - log fatal for better development
  if (import.meta.dev) {
    console.error(toLog);
  }

  switch (options?.type ?? LOG_TYPES.ALL) {
    case LOG_TYPES.SQLITE: {
      sqliteLogger.error({
        stack: new Error("sqlite error").stack,
        value: toLog,
      });
      break;
    }
    default: {
      allLogger.error({
        stack: new Error("fatal").stack,
        value: toLog,
      });
      break;
    }
  }
}
//#endregion logger
