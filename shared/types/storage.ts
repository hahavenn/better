import type z from "zod";

import type StorageSettingsSchema from "~~/shared/schemas/storage/settings.js";
import type StorageToUpdateSchema from "~~/shared/schemas/storage/toUpdate.js";

/**
 * Complete file storage policy and its concurrency version.
 *
 * @description
 * Derived from the shared schema so byte limits and revision validation stay
 * consistent between the administrator form and server.
 */
export type StorageSettings = z.output<typeof StorageSettingsSchema>;

/**
 * Password-confirmed replacement of the expected policy revision.
 *
 * @description
 * Contains all policy values, the revision the administrator reviewed and the
 * current password, which is used only to authorize this request.
 */
export type StorageToUpdate = z.output<typeof StorageToUpdateSchema>;

/**
 * Administrative policy, database size and private storage filesystem snapshot.
 *
 * @description
 * All sizes use decimal bytes. Capacity is measured for the configured file
 * root and does not describe a database hosted on a different filesystem.
 */
export type StorageOverview = {
  /**
   * Disk bytes used by the connected PostgreSQL database, or null if unavailable.
   *
   * @description
   * Includes database tables and indexes, independently of the upload filesystem.
   * This informational measurement does not change the file quota or free reserve.
   */
  databaseBytes: number | null;
  /**
   * Authoritative limits and revision currently stored by the server.
   *
   * @description
   * Uses the shared defaults at revision zero until the first successful save.
   */
  settings: StorageSettings;
  /**
   * Current capacity, or null when storage inspection could not complete.
   *
   * @description
   * A null value keeps the policy visible but prevents admitting new file writes.
   * Statistics are a snapshot and are checked again before saving or writing.
   */
  capacity: {
    /**
     * Bytes available for additional upload reservations.
     *
     * @description
     * The smaller of remaining file quota and available filesystem bytes after
     * subtracting outstanding upload promises and the free disk reserve; never
     * negative.
     */
    availableBytes: number;
    /**
     * Filesystem bytes currently available to the application process.
     *
     * @description
     * Includes space the configured reserve must leave free. Obtained from
     * statfs.bavail rather than the privileged-user block count.
     */
    diskFreeBytes: number;
    /**
     * Total byte capacity of the filesystem containing the private file root.
     *
     * @description
     * Includes space used by other applications, the database and logs when
     * they share this filesystem.
     */
    diskTotalBytes: number;
    /**
     * Largest file quota currently compatible with the free disk reserve.
     *
     * @description
     * Equals stored bytes plus available filesystem bytes minus the configured
     * reserve, bounded to a nonnegative safe integer. The administrator must
     * also respect stored bytes plus outstanding reservations as a lower bound.
     */
    maxStorageBytes: number;
    /**
     * Promised upload bytes that have not yet been written.
     *
     * @description
     * Includes remaining original bytes and bounded tus metadata overhead.
     * Already stored portions are counted in usedBytes instead.
     */
    reservedBytes: number;
    /**
     * Logical byte lengths of files physically present under the private root.
     *
     * @description
     * Includes originals, upload fragments, metadata and orphan files until
     * removed. This is distinct from filesystem block allocation.
     */
    usedBytes: number;
  } | null;
};
