import pino from "pino";

import LOG_TYPES from "~~/server/constants/logs.js";

import LogStorage from "./logStorage/index.js";

const pinoOptions = {
  level: "error",
  nestedKey: "fatalObject",
};
const databaseLogger = pino(pinoOptions, LogStorage.destination("database"));
const allLogger = pino(pinoOptions, LogStorage.destination("general"));

/**
 * Choose one destination for the error and its call-site stack.
 */
type LoggerOptions = {
  /**
   * Route database errors separately from general application errors.
   *
   * @default LOG_TYPES.ALL
   */
  type?: (typeof LOG_TYPES)[keyof typeof LOG_TYPES];
};

/**
 * Queue a structured error for the selected Pino channel.
 *
 * @description
 * The general channel is the default. Development also prints the
 * value to stderr. Both file destinations share rotation and queue limits.
 * @param toLog - Diagnostic value to include alongside the call-site stack
 * @param options - Optional destination selection
 */
export default function (toLog: unknown, options?: LoggerOptions) {
  if (import.meta.dev) {
    console.error(toLog);
  }

  switch (options?.type ?? LOG_TYPES.ALL) {
    case LOG_TYPES.DATABASE: {
      databaseLogger.error({
        stack: new Error("database error").stack,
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
