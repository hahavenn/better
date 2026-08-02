/**
 * Type of logs that project handling.
 * Used for separate log files
 */
const LOG_TYPES = {
  /**
   * All errors to log
   */
  ALL: "all",
  /**
   * Log errors for unhandled sqlite results/errors
   */
  SQLITE: "sqlite",
} as const;

export default LOG_TYPES;
