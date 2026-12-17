import storageMessageKey from "~/utils/errors/storageMessageKey.js";

/**
 * i18n keys of the localized error messages, keyed by HTTP status
 *
 * @description
 * `0` is used for a network failure (the status is unavailable), the rest are
 * the common HTTP errors the API returns
 */
const ERROR_MESSAGE_KEYS: Record<number, string> = {
  0: "errors.network",
  400: "errors.bad_request",
  401: "errors.unauthorized",
  403: "errors.forbidden",
  404: "errors.not_found",
  409: "errors.conflict",
  413: "errors.file_too_large",
  422: "errors.validation",
  500: "errors.server",
  503: "errors.unavailable",
};

/**
 * Fallback key used for statuses without a dedicated message
 */
const DEFAULT_ERROR_MESSAGE_KEY = "errors.unknown";

/**
 * Resolve the i18n key of a localized error message by an HTTP status code
 *
 * @description
 * A pure mapping from a numeric status to a message key — the translation
 * itself is done by the caller (components/stores), so the utility stays
 * usable outside of a Nuxt setup context
 *
 * @param code - Numeric HTTP status code (`0` when the status is unavailable, e.g. a network failure)
 * @param message - Optional safe server reason distinguishing storage failures
 *
 * @return i18n key of the localized error message
 */
export default function (code: number, message?: string | null): string {
  if (code === 507) {
    return storageMessageKey(message);
  }
  return ERROR_MESSAGE_KEYS[code] ?? DEFAULT_ERROR_MESSAGE_KEY;
}
