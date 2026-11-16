/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import {
  SPACE_TYPES,
  SPACE_TYPES_TUPLE,
} from "~~/shared/constants/spaces/types.js";

describe("spaces types constants", () => {
  it("SPACE_TYPES_TUPLE contains every SPACE_TYPES value", () => {
    for (const [key, value] of Object.entries(SPACE_TYPES)) {
      expect(
        (SPACE_TYPES_TUPLE as readonly string[]).includes(value),
        `SPACE_TYPES_TUPLE is missing value "${value}" of SPACE_TYPES.${key} - add it to the tuple`,
      ).toBe(true);
    }
  });

  it("SPACE_TYPES_TUPLE contains no values absent from SPACE_TYPES", () => {
    const objectValues = Object.values(SPACE_TYPES) as string[];

    for (const value of SPACE_TYPES_TUPLE) {
      expect(
        objectValues.includes(value),
        `SPACE_TYPES_TUPLE value "${value}" does not exist in SPACE_TYPES - remove it or add to the object`,
      ).toBe(true);
    }
  });

  it("SPACE_TYPES_TUPLE has no duplicates", () => {
    expect(new Set(SPACE_TYPES_TUPLE).size).toBe(SPACE_TYPES_TUPLE.length);
  });
});
