import { useNuxtApp, useUserSession } from "#imports";

import type {
  SafeFetchOnError,
  SafeFetchResult,
} from "~/types/fetch/safeFetch.js";

import resolveErrorToast from "~/utils/fetch/resolveErrorToast.js";
import safeFetch from "~/utils/fetch/safeFetch.js";

import useRequestsStore from "~/stores/requests.js";
import useSessionLifecycleStore from "~/stores/sessionLifecycle.ts";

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
  // Setup-style Pinia stores do not have a Vue component instance, so
  // `useI18n()` cannot be called while a store creates this composable. Nuxt's
  // injected global composer is available in both component and store setup.
  const { $i18n } = useNuxtApp();
  const { loggedIn } = useUserSession();
  const toast = useToast();
  const sessionLifecycleStore = useSessionLifecycleStore();
  const requests = useRequestsStore();

  return async <Data = undefined>(
    url: string,
    fetchOptions?: Parameters<typeof safeFetch>[1],
    options?: {
      onError?: SafeFetchOnError;
    },
  ): Promise<SafeFetchResult<Data>> => {
    const wasLoggedIn = loggedIn.value;
    const owner = requests.getSignal();
    const result = await safeFetch<Data>(url, {
      ...fetchOptions,
      signal: fetchOptions?.signal
        ? AbortSignal.any([
            owner,
            fetchOptions.signal,
          ])
        : owner,
    });

    if (owner.aborted) {
      return {
        ok: false,
        error: {
          cancelled: true,
          code: 0,
          message: null,
        },
      };
    }

    if (!result.ok && result.error.cancelled) {
      return result;
    }

    if (!result.ok && result.error.code === 401 && wasLoggedIn) {
      if (import.meta.client) {
        sessionLifecycleStore.end();
      }

      return result;
    }

    if (!result.ok) {
      const toastContent = resolveErrorToast(
        options?.onError,
        result.error.code,
        result.error.message,
      );

      // Toasts live only in the browser — never enqueue one during SSR
      if (toastContent && import.meta.client) {
        toast.show({
          description: $i18n.t(toastContent.messageKey),
          type: toastContent.type,
        });
      }
    }

    return result;
  };
}
