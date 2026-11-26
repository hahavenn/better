import abortable from "~/utils/fetch/abortable.js";

/**
 * Apply the session boundary to native requests, including auth refreshes.
 *
 * @param transport - Browser transport owned by the client plugin
 * @param getSignal - Current application request generation
 * @param origin - Application origin used to resolve relative request URLs
 * @return Fetch implementation preserving caller signals and session DELETE
 */
export default function (
  transport: typeof globalThis.fetch,
  getSignal: () => AbortSignal,
  origin: string,
): typeof globalThis.fetch {
  return (input, options) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request?.url ?? String(input), origin);
    const method = (options?.method ?? request?.method ?? "GET").toUpperCase();
    if (
      url.origin === origin &&
      url.pathname === "/api/_auth/session" &&
      method === "DELETE"
    ) {
      return transport(input, options);
    }
    const owner = getSignal();
    const caller =
      options && "signal" in options ? options.signal : request?.signal;
    const signal = caller
      ? AbortSignal.any([
          owner,
          caller,
        ])
      : owner;
    return abortable(
      () =>
        transport(input, {
          ...options,
          signal,
        }),
      signal,
    );
  };
}
