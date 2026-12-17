import z from "zod";

/**
 * Validate the complete byte policy and expected revision.
 *
 * @description
 * Revision zero represents unsaved defaults. Positive file limits and a
 * nonnegative reserve must remain safe integers for transport and arithmetic.
 */
const StorageSettingsSchema = z.strictObject({
  /**
   * Maximum byte length allowed for each newly admitted file.
   *
   * @description
   * Previously accepted resumable reservations keep their original size limit.
   */
  maxFileBytes: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  /**
   * Maximum combined stored and promised file bytes.
   *
   * @description
   * The free filesystem reserve is additional to this quota.
   */
  maxStorageBytes: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  /**
   * Available filesystem bytes that file uploads must leave free.
   *
   * @description
   * This logical reserve can be used by the database, logs and other processes.
   */
  reserveBytes: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),

  /**
   * Policy version expected by a compare-and-swap update.
   *
   * @description
   * Zero is used before the first persisted policy; every successful save
   * increments the version.
   */
  revision: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
});
export default StorageSettingsSchema;
