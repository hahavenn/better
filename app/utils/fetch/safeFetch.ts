import { FetchError } from "ofetch";

import type { SafeFetchResult } from "~/types/fetch/safeFetch.js";

import abortable from "~/utils/fetch/abortable.js";

/**
 * Fetch wrapper around `$fetch` that doesn't throw on error responses.
 *
 * @description
 * Retries 503 responses up to three times. Signals settle cancellation promptly
 * and remain combined with the request deadline when both are supplied.
 *
 *
 * @param url - Request URL
 * @param options - Optional `$fetch` options (method, body, query, etc.)
 *
 * @return Returns `{ ok: true, data }` on success or `{ ok: false, error: { cancelled, message, code } }` on failure,
 * where `code` is a numeric HTTP status (`0` when status is unavailable, e.g. network failure)
 * and `message` is `null` when the error has no meaningful message. Cancelled
 * requests use `cancelled: true`, code 0 and no message; other failures use false.
 */
export default async function <Data = undefined>(
  url: string,
  options?: Parameters<typeof $fetch>[1],
): Promise<SafeFetchResult<Data>> {
  const callerSignal = options?.signal;
  const signal = options?.timeout
    ? AbortSignal.any([
        ...(callerSignal
          ? [
              callerSignal,
            ]
          : []),
        AbortSignal.timeout(options.timeout),
      ])
    : callerSignal;
  try {
    const request = () =>
      $fetch<Data>(url, {
        ...options,
        ...(signal
          ? {
              signal,
              timeout: 0,
            }
          : {}),
        retry: 3,
        retryStatusCodes: [
          503,
        ],
      });
    const data = signal ? await abortable(request, signal) : await request();

    return {
      data,
      ok: true,
    };
  } catch (error) {
    const cause = error instanceof FetchError ? error.cause : error;
    if (
      callerSignal?.aborted ||
      ((cause instanceof Error || cause instanceof DOMException) &&
        cause.name === "AbortError")
    ) {
      return {
        error: {
          cancelled: true,
          code: 0,
          message: null,
        },
        ok: false,
      };
    }
    if (!(error instanceof FetchError)) {
      return {
        error: {
          cancelled: false,
          code: 0,
          message: null,
        },
        ok: false,
      };
    }

    const body: unknown = error.data;
    // HTTP/2 omits the reason phrase. Nitro supplies it in the error body.
    const statusMessage =
      body &&
      typeof body === "object" &&
      "statusMessage" in body &&
      typeof body.statusMessage === "string"
        ? body.statusMessage
        : null;
    return {
      error: {
        cancelled: false,
        code: error.statusCode ?? 0,
        message: statusMessage ?? (error.statusText || null),
      },
      ok: false,
    };
  }
}
