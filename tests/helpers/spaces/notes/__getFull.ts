import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import getById from "../__getById.js";

/**
 * Load a Notes fixture and reject unexpected registry dispatch.
 *
 * @param cookie - Authenticated session
 * @param spaceId - Notes space ID
 * @return Full Notes payload
 */
export default async function (cookie: string, spaceId: string) {
  const { space } = await getById(cookie, spaceId);
  if (space.type !== SPACE_TYPES.NOTES) {
    throw new Error("Expected a Notes space");
  }

  return space;
}
