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
   * Log unhandled database errors
   */
  DATABASE: "database",
} as const;

export default LOG_TYPES;
