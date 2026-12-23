import type { PasswordProtectionResponse } from "~~/shared/apiResponses/spaces/values/passwords/index.js";
import type createContext from "./__context.js";

import { passwordUrl } from "~~/shared/constants/spaces/values/passwords/endpoints.js";

/**
 * Load only the metadata needed to unlock the source or destination.
 *
 * @param context - Request and lifetime of the current client
 * @param id - Requested space, defaulting to this client's vault
 * @return Revisions and optional wrapped key for the current opening
 */
export default async function (
  context: ReturnType<typeof createContext>,
  id = context.spaceId,
) {
  const { request, signal } = context;

  signal.throwIfAborted();
  const result = await request<PasswordProtectionResponse>(
    passwordUrl(id, "protection"),
    {
      signal,
    },
    {
      onError: "silent",
    },
  );
  signal.throwIfAborted();

  if (!result.ok) {
    throw new Error(
      result.error.cancelled ? "cancelled" : String(result.error.code),
    );
  }

  return result.data;
}
