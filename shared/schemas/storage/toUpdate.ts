import StorageSettingsSchema from "~~/shared/schemas/storage/settings.js";
import UserVerifyPasswordSchema from "~~/shared/schemas/users/verifyPassword.js";

/**
 * Validate one complete, password-confirmed policy replacement.
 *
 * @description
 * The maximum individual file size must fit within the requested file quota.
 * Filesystem-dependent bounds are checked by the service at save time.
 */
const StorageToUpdateSchema = StorageSettingsSchema.extend({
  /**
   * Current password of the authenticated administrator.
   *
   * @description
   * Verified for this mutation and excluded from the persisted policy and
   * response; it does not create reusable confirmation state.
   */
  password: UserVerifyPasswordSchema.shape.password,
}).refine((value) => value.maxFileBytes <= value.maxStorageBytes, {
  message: "File limit exceeds storage quota",
  path: [
    "maxFileBytes",
  ],
});
export default StorageToUpdateSchema;
