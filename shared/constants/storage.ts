/**
 * Initial file policy used before an administrator saves settings.
 *
 * @description
 * All quantities use decimal bytes; the reserve is separate from the file
 * quota and does not preallocate filesystem blocks.
 */
export const STORAGE_DEFAULTS = {
  /**
   * Default maximum byte length of one newly admitted file.
   *
   * @description
   * Corresponds to 100 decimal megabytes.
   */
  maxFileBytes: 100_000_000,
  /**
   * Default combined quota for stored bytes and unfinished uploads.
   *
   * @description
   * Corresponds to 10 decimal gigabytes, excluding the free disk reserve.
   */
  maxStorageBytes: 10_000_000_000,
  /**
   * Default filesystem bytes that uploads must leave available.
   *
   * @description
   * Corresponds to 2 decimal gigabytes for other server activity.
   */
  reserveBytes: 2_000_000_000,
} as const;

/**
 * Administrative endpoint for reading and replacing the file policy.
 *
 * @description
 * Both methods require current administrative membership; mutation also
 * requires the current password and expected policy revision.
 */
export const STORAGE_ENDPOINT = "/api/admin/storage";

/**
 * Stable failure reasons shared by storage services and client feedback.
 *
 * @description
 * Clients map these values to localized messages instead of displaying raw
 * filesystem or PostgreSQL diagnostics.
 */
export const STORAGE_MESSAGES = {
  QUOTA: "File storage quota exceeded",
  DISK: "Insufficient free disk space",
  UNAVAILABLE: "Storage capacity unavailable",
  FILE_SIZE: "File exceeds the configured size limit",
  DATABASE: "Database storage exhausted",
} as const;
