import { useI18n } from "#imports";

import type {
  SafeFetchOnError,
  SafeFetchResult,
} from "~/types/fetch/safeFetch.js";

import resolveErrorToast from "~/utils/fetch/resolveErrorToast.js";
import safeFetch from "~/utils/fetch/safeFetch.js";

import useToast from "~/composables/useToast.ts";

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
      const toastContent = resolveErrorToast(
        options?.onError,
        result.error.code,
      );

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
