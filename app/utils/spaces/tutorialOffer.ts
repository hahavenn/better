import type { SpaceBase, SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TUTORIAL_OFFER_STORAGE_KEY } from "~/constants/spaces/storageKeys.js";
import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";
import { SPACE_TYPES_TUPLE } from "~~/shared/constants/spaces/types.js";

type SpaceTutorialOffer = {
  spaceId: SpaceBase["id"];
  type: SpaceType;
};

/**
 * Remove the pending tutorial offer from the current browser tab
 */
function __clear() {
  if (import.meta.client) {
    sessionStorage.removeItem(SPACE_TUTORIAL_OFFER_STORAGE_KEY);
  }
}

export default {
  /**
   * Remove the pending tutorial offer from the current browser tab
   */
  clear: __clear,

  /**
   * Read and validate the pending tutorial offer for the current browser tab
   *
   * @return Valid offer, or `null` when it is missing or malformed
   */
  read(): SpaceTutorialOffer | null {
    if (!import.meta.client) {
      return null;
    }

    const value = sessionStorage.getItem(SPACE_TUTORIAL_OFFER_STORAGE_KEY);
    if (value === null) {
      return null;
    }

    try {
      const parsed: unknown = JSON.parse(value);
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        !("spaceId" in parsed) ||
        !("type" in parsed) ||
        typeof parsed.spaceId !== "string" ||
        typeof parsed.type !== "string" ||
        !UUID_V4_REGEX.test(parsed.spaceId) ||
        !SPACE_TYPES_TUPLE.some((spaceType) => spaceType === parsed.type)
      ) {
        __clear();
        return null;
      }

      return {
        spaceId: parsed.spaceId,
        type: parsed.type,
      } as SpaceTutorialOffer;
    } catch {
      __clear();
      return null;
    }
  },

  /**
   * Store a pending tutorial offer for the current browser tab
   *
   * @param offer - Newly created space whose tutorial may be offered
   */
  write(offer: SpaceTutorialOffer) {
    if (import.meta.client) {
      sessionStorage.setItem(
        SPACE_TUTORIAL_OFFER_STORAGE_KEY,
        JSON.stringify(offer),
      );
    }
  },
};
