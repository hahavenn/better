/**
 * Maximum number of recent actions included in a submission.
 */
export const MAX_ACTION_LOG_ENTRIES = 20;

/**
 * Character limit for a sanitized application path.
 */
export const MAX_ACTION_LOG_ROUTE_LENGTH = 2048;

/**
 * Maximum serialized length of each settings field in an action.
 */
export const MAX_ACTION_LOG_SETTINGS_LENGTH = 4096;

/**
 * Character limit for the semantic action identifier.
 */
export const MAX_ACTION_LOG_TARGET_LENGTH = 128;

/**
 * Maximum description length shared by the form, validator and database.
 */
export const MAX_ERROR_REPORT_DESCRIPTION_LENGTH = 4000;

/**
 * Maximum number of private originals in a single submission.
 */
export const MAX_ERROR_REPORT_FILES = 10;

/**
 * Inclusive byte limit for each original before storage.
 */
export const MAX_ERROR_REPORT_FILE_BYTES = 20_000_000;

/**
 * Validation message mapped to HTTP 413 for an oversized attachment.
 */
export const ERROR_REPORT_FILE_TOO_LARGE =
  "Error report attachment exceeds 20 MB";

/**
 * Anonymous submission endpoint for JSON and multipart feedback.
 */
export const ERROR_REPORTS_ENDPOINT = "/api/error-reports";

/**
 * Public read-only URL for the site-wide feedback default.
 */
export const ERROR_REPORT_SETTINGS_ENDPOINT = "/api/error-reports/settings";

/**
 * Submission categories accepted from clients, including anonymous visitors.
 */
export const REPORT_TYPES = [
  "error",
  "suggestion",
] as const;

/**
 * States administrators may assign to saved feedback in either category.
 */
export const REPORT_STATUSES = [
  "new",
  "inProgress",
  "resolved",
  "rejected",
] as const;
