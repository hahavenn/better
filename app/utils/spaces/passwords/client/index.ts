import type useSafeFetch from "~/composables/useSafeFetch.js";

import createContext from "./__context.js";
import getAccess from "./__getAccess.js";
import getPages from "./__getPages.js";
import getProtection from "./__getProtection.js";
import runBatch from "./__runBatch.js";

/**
 * Bind vault requests to a single opening or file dialog.
 *
 * @param request - Session-aware fetch function
 * @param spaceId - Active vault ID
 * @param signal - Aborted when the owner releases access
 * @return Access, metadata, request, pagination and batch operations
 */
export default function (
  request: ReturnType<typeof useSafeFetch>,
  spaceId: string,
  signal: AbortSignal,
) {
  const context = createContext(request, spaceId, signal);
  const passwordClient = {
    getAccess,
    getPages: getPages.bind(null, context),
    getProtection: getProtection.bind(null, context),
    runBatch: runBatch.bind(null, context),
    send: context.send,
  };

  return passwordClient;
}
