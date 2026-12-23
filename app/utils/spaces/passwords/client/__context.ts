import type useSafeFetch from "~/composables/useSafeFetch.js";

import createSend from "./__createSend.js";

/**
 * Bind transport and cancellation to one client instance.
 *
 * @param request - Session-aware request function
 * @param spaceId - Vault selected when opening this client
 * @param signal - Lifetime of the owning space or file dialog
 * @return Dependencies shared by this client's operations
 */
export default function (
  request: ReturnType<typeof useSafeFetch>,
  spaceId: string,
  signal: AbortSignal,
) {
  return {
    request,
    signal,
    spaceId,
    send: createSend(request, spaceId, signal),
  };
}
