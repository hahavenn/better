import { describe, expect, it } from "vitest";

import { LOADING_GRADIENT_TYPES } from "~~/app/constants/loading/gradientTypes.js";

describe("loading gradient types constants", () => {
  it("contains all 12 gradient variants", () => {
    expect(LOADING_GRADIENT_TYPES).toStrictEqual([
      0,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
    ]);
  });

  it("has no duplicates", () => {
    expect(new Set(LOADING_GRADIENT_TYPES).size).toBe(
      LOADING_GRADIENT_TYPES.length,
    );
  });

  it("matches the array index of every variant", () => {
    for (const [index, gradientType] of LOADING_GRADIENT_TYPES.entries()) {
      expect(
        gradientType,
        `LOADING_GRADIENT_TYPES[${index}] must be ${index} — the random pick relies on the index being the variant number`,
      ).toBe(index);
    }
  });
});
