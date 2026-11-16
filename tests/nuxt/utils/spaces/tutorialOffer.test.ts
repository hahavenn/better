/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { afterEach, describe, expect, it } from "vitest";

import { SPACE_TUTORIAL_OFFER_STORAGE_KEY } from "~/constants/spaces/storageKeys.js";

import tutorialOffer from "~/utils/spaces/tutorialOffer.js";

const OFFER = {
  spaceId: "00000000-0000-4000-8000-000000000000",
  type: "notes",
} as const;

afterEach(() => {
  sessionStorage.clear();
});

describe("tutorialOffer", () => {
  it("writes, reads and clears a valid offer in session storage", () => {
    tutorialOffer.write(OFFER);

    expect(tutorialOffer.read()).toEqual(OFFER);
    expect(sessionStorage.getItem(SPACE_TUTORIAL_OFFER_STORAGE_KEY)).toBe(
      JSON.stringify(OFFER),
    );

    tutorialOffer.clear();
    expect(tutorialOffer.read()).toBeNull();
  });

  it.each([
    [
      "invalid JSON",
      "{",
    ],
    [
      "an invalid UUID",
      JSON.stringify({
        ...OFFER,
        spaceId: "space-id",
      }),
    ],
    [
      "an unknown space type",
      JSON.stringify({
        ...OFFER,
        type: "unknown",
      }),
    ],
    [
      "an incomplete object",
      JSON.stringify({
        spaceId: OFFER.spaceId,
      }),
    ],
  ])("rejects and removes %s", (_name, value) => {
    sessionStorage.setItem(SPACE_TUTORIAL_OFFER_STORAGE_KEY, value);

    expect(tutorialOffer.read()).toBeNull();
    expect(sessionStorage.getItem(SPACE_TUTORIAL_OFFER_STORAGE_KEY)).toBeNull();
  });
});
