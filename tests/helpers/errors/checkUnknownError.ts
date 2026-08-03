import { FetchError } from "ofetch";

/**
 * Check provided error for unknown type.
 * If `error` is not `FetchError` from `ofetch`,
 * than throw error as unknown for fix it.
 * If `error` is `FetchError`, than handle can go on
 */
export default function (error: unknown) {
  if (!(error instanceof FetchError)) {
    throw new Error("Unknown error", {
      cause: error,
    });
  }
}
