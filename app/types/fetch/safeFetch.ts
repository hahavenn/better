import type { ToastType } from "~/types/toast/toast.js";

/**
 * Result of a fetch call that never throws.
 * Either the response data or a structured error with numeric HTTP-like code
 *
 * @description
 * On success: `{ ok: true, data }`.
 * On failure: `{ ok: false, error: { cancelled, message, code } }`.
 *
 * @template Data - Expected type of the successful response body (`undefined` by default,
 * for endpoints that return no body, e.g. 204 responses)
 */
export type SafeFetchResult<Data> =
  | {
      data: Data;
      ok: true;
    }
  | {
      error: {
        cancelled: boolean;
        code: number;
        message: string | null;
      };
      ok: false;
    };

/**
 * Desired reaction to a failed request
 *
 * @description
 * `silent` shows nothing (a background request whose failure is handled by
 * the caller), `warning` shows a warning that the data could not be refreshed
 * after a successful action, an object overrides both the type and the
 * localized message. When omitted, an `error` toast with a message resolved
 * from the HTTP status is shown
 */
export type SafeFetchOnError =
  | "silent"
  | "warning"
  | {
      messageKey: string;
      type: ToastType;
    };
