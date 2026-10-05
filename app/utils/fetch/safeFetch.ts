import { FetchError } from "ofetch";

import type { SafeFetchResult } from "~/types/fetch/safeFetch.js";

/**
 * Fetch wrapper around `$fetch` that doesn't throw on error responses.
 *
 * @description
 * Retries the request up to 3 times automatically when the server responds with 503.
 *
 *
 * @param url - Request URL
 * @param options - Optional `$fetch` options (method, body, query, etc.)
 *
 * @return Returns `{ ok: true, data }` on success or `{ ok: false, error: { message, code } }` on failure,
 * where `code` is a numeric HTTP status (`0` when status is unavailable, e.g. network failure)
 * and `message` is `null` when the error has no meaningful message.
 */
export default async function <Data = undefined>(
  url: string,
  options?: Parameters<typeof $fetch>[1],
): Promise<SafeFetchResult<Data>> {
  try {
    const data = await $fetch<Data>(url, {
      ...options,
      retry: 3,
      retryStatusCodes: [
        503,
      ],
    });

    return {
      data,
      ok: true,
    };
  } catch (error) {
    if (!(error instanceof FetchError)) {
      return {
        error: {
          code: 0,
          message: null,
        },
        ok: false,
      };
    }

    return {
      error: {
        code: error.statusCode ?? 0,
        message: error.statusText ?? null,
      },
      ok: false,
    };
  }
}
