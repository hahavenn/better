import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

/**
 * Resolve a safe, shared storage error without displaying server diagnostics.
 *
 * @param message - Safe HTTP status message or tus response body
 * @return Localized message key for known causes, otherwise generic storage failure
 */
export default function (message: string | null | undefined) {
  const value = message?.trim();
  if (value === STORAGE_MESSAGES.QUOTA) {
    return "errors.storage_quota";
  }
  if (value === STORAGE_MESSAGES.UNAVAILABLE) {
    return "errors.storage_unavailable";
  }
  if (value === STORAGE_MESSAGES.DATABASE) {
    return "errors.database_storage";
  }
  return "errors.storage_full";
}
