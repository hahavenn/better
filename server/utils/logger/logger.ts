import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import pino from "pino";

import LOG_TYPES from "../../constants/logs";

const __dirname = dirname(fileURLToPath(import.meta.url));

const sqliteLogger = pino(
  {
    level: "error",
    nestedKey: "fatalObject",
  },
  pino.destination({
    dest: resolve(__dirname, "..", "..", "logs", "sqlite.logs"),
    mkdir: true,
  }),
);
const allLogger = pino(
  {
    level: "error",
    nestedKey: "fatalObject",
  },
  pino.destination({
    dest: resolve(__dirname, "..", "..", "logs", "all.logs"),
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
 * Main logger to log errors in logs/*.logs files.
 *
 * @description
 * If no type specified - log to `all.logs file`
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
    // biome-ignore lint/suspicious/noConsole: for better development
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
