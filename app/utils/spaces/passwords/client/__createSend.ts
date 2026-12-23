import type useSafeFetch from "~/composables/useSafeFetch.js";
import type { PasswordResult } from "~~/shared/apiResponses/spaces/values/passwords/index.js";
import type { PasswordCommandPayloads } from "~~/shared/types/spaces/values/passwords/index.js";

import { passwordUrl } from "~~/shared/constants/spaces/values/passwords/endpoints.js";

/**
 * Create the command sender for one vault while preserving payload types.
 *
 * @param request - Session-aware request function
 * @param spaceId - Vault ID for the endpoint URL
 * @param signal - Default lifetime of commands on this client
 * @return A sender whose payload type follows the selected command
 */
export default function (
  request: ReturnType<typeof useSafeFetch>,
  spaceId: string,
  signal: AbortSignal,
) {
  /**
   * Send a typed command and discard results after cancellation.
   *
   * @template K - Command name selecting the request type
   * @param action - Vault operation
   * @param body - Original payload reused for a transport retry
   * @param cancel - Request lifetime, defaulting to the client lifetime
   * @return Result for this command or its existing receipt
   */
  async function send<K extends keyof PasswordCommandPayloads>(
    action: K,
    body: PasswordCommandPayloads[K],
    cancel = signal,
  ) {
    cancel.throwIfAborted();
    const update = action === "update";

    const url = passwordUrl(
      spaceId,
      action,
      update && "entry" in body ? body.entry.id : undefined,
    );

    const attempt = () =>
      request<PasswordResult>(
        url,
        {
          method: update ? "PATCH" : "POST",
          body,
          signal: cancel,
        },
        {
          onError: "silent",
        },
      );

    const first = await attempt();
    cancel.throwIfAborted();

    // A disconnected client may have missed the receipt. Reuse the exact
    // command, including operationId and offset, on one transport retry.
    const response =
      !(first.ok || first.error.cancelled) &&
      first.error.code === 0 &&
      "operationId" in body
        ? await attempt()
        : first;
    cancel.throwIfAborted();

    if (!response.ok) {
      throw new Error(
        response.error.cancelled ? "cancelled" : String(response.error.code),
      );
    }

    return response.data;
  }

  return send;
}
