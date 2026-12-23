import { API_PREFIX } from "~~/shared/constants/endpoints.js";

/**
 * Route suffixes shared by password space requests.
 */
const PASSWORD_ENDPOINTS = {
  protection: "protection",
  resolve: "resolve",
  page: "page",
  create: "entries",
  update: "entries/[entryId]",
  delete: "delete",
  transfer: "transfer",
  change: "protection/change",
  start: "operations/start",
  part: "operations/part",
  commit: "operations/commit",
  cancel: "operations/cancel",
  status: "operations/status",
};

/**
 * Build a vault endpoint without putting credentials in the URL.
 *
 * @param spaceId - Vault ID, ignored for creation lookup
 * @param action - Operation selecting the route
 * @param entryId - Required for updates only
 * @return Relative API path
 */
export function passwordUrl(
  spaceId: string,
  action: keyof typeof PASSWORD_ENDPOINTS,
  entryId = "",
) {
  const path = action === "resolve" ? "" : `${spaceId}/`;
  return `/${API_PREFIX}/spaces/${path}passwords/${PASSWORD_ENDPOINTS[action].replace("[entryId]", entryId)}`;
}
