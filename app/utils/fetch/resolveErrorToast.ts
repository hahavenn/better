import type { SafeFetchOnError } from "~/types/fetch/safeFetch.js";
import type { ToastType } from "~/types/toast/toast.js";

import errorMessageKey from "~/utils/errors/errorMessageKey.js";

/**
 * Resolve the toast to show for a failed request
 *
 * @param onError - Error reaction passed by the caller
 * @param code - Numeric HTTP status of the failed request
 * @param message - Optional safe server reason used for storage-specific feedback
 * @return Toast content to show, or `null` when nothing should be shown
 */
export default function (
  onError: SafeFetchOnError | undefined,
  code: number,
  message?: string | null,
): {
  messageKey: string;
  type: ToastType;
} | null {
  if (onError === "silent") {
    return null;
  }

  if (onError === "warning") {
    return {
      messageKey: "errors.refresh_failed",
      type: "warning",
    };
  }

  if (onError) {
    return onError;
  }

  return {
    messageKey: errorMessageKey(code, message),
    type: "error",
  };
}
