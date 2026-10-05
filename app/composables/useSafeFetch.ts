import { useI18n } from "#imports";

import type {
  SafeFetchOnError,
  SafeFetchResult,
} from "~/types/fetch/safeFetch.js";
import type { ToastType } from "~/types/toast/toast.js";

import errorMessageKey from "~/utils/errors/errorMessageKey.js";
import safeFetch from "~/utils/fetch/safeFetch.js";

import useToast from "~/composables/useToast.ts";

/**
 * i18n key of the message shown when a background refresh fails after a
 * successful action (the `warning` reaction)
 */
const REFRESH_FAILED_MESSAGE_KEY = "errors.refresh_failed";

/**
 * Resolve the toast to show for a failed request
 *
 * @description
 * The default reaction (no option) is an `error` toast whose message is
 * resolved from the HTTP status. `silent` shows nothing, `warning` reports a
 * failed background refresh, an object overrides the type and the message
 *
 * @param onError - Error reaction passed by the caller
 * @param code - Numeric HTTP status of the failed request
 *
 * @return Toast content to show, or `null` when nothing should be shown
 */
function __resolveToast(
  onError: SafeFetchOnError | undefined,
  code: number,
): {
  messageKey: string;
  type: ToastType;
} | null {
  if (onError === "silent") {
    return null;
  }

  if (onError === "warning") {
    return {
      messageKey: REFRESH_FAILED_MESSAGE_KEY,
      type: "warning",
    };
  }

  if (onError) {
    return onError;
  }

  return {
    messageKey: errorMessageKey(code),
    type: "error",
  };
}

/**
 * `safeFetch` wrapper that reports request failures through a toast
 *
 * @description
 * Centralizes the error toast: on a failed request it shows a localized
 * message on the client (never on the server) and returns the result as-is,
 * so the caller still handles both branches explicitly. The reaction is
 * chosen per call via `onError`; the default is an `error` toast with a
 * message resolved from the HTTP status
 *
 * @return Request function with the same result contract as `safeFetch`
 */
export default function (): <Data = undefined>(
  url: string,
  fetchOptions?: Parameters<typeof safeFetch>[1],
  options?: {
    onError?: SafeFetchOnError;
  },
) => Promise<SafeFetchResult<Data>> {
  // Explicitly global scope: this composable is used from stores, which have
  // no local i18n scope — calling `useI18n()` without options here makes
  // vue-i18n treat it as a duplicate local-scope call inside components
  const { t } = useI18n({
    useScope: "global",
  });
  const toast = useToast();

  return async <Data = undefined>(
    url: string,
    fetchOptions?: Parameters<typeof safeFetch>[1],
    options?: {
      onError?: SafeFetchOnError;
    },
  ): Promise<SafeFetchResult<Data>> => {
    const result = await safeFetch<Data>(url, fetchOptions);

    if (!result.ok) {
      const toastContent = __resolveToast(options?.onError, result.error.code);

      // Toasts live only in the browser — never enqueue one during SSR
      if (toastContent && import.meta.client) {
        toast.show({
          description: t(toastContent.messageKey),
          type: toastContent.type,
        });
      }
    }

    return result;
  };
}
