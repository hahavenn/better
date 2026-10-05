import { describe, expect, it } from "vitest";

import {
  WORKSPACE_TYPES,
  WORKSPACE_TYPES_TUPLE,
} from "~~/shared/constants/workspaces/types.js";

describe("workspaces types constants", () => {
  it("WORKSPACE_TYPES_TUPLE contains every WORKSPACE_TYPES value", () => {
    for (const [key, value] of Object.entries(WORKSPACE_TYPES)) {
      expect(
        (WORKSPACE_TYPES_TUPLE as readonly string[]).includes(value),
        `WORKSPACE_TYPES_TUPLE is missing value "${value}" of WORKSPACE_TYPES.${key} - add it to the tuple`,
      ).toBe(true);
    }
  });

  it("WORKSPACE_TYPES_TUPLE contains no values absent from WORKSPACE_TYPES", () => {
    const objectValues = Object.values(WORKSPACE_TYPES) as string[];

    for (const value of WORKSPACE_TYPES_TUPLE) {
      expect(
        objectValues.includes(value),
        `WORKSPACE_TYPES_TUPLE value "${value}" does not exist in WORKSPACE_TYPES - remove it or add to the object`,
      ).toBe(true);
    }
  });

  it("WORKSPACE_TYPES_TUPLE has no duplicates", () => {
    expect(new Set(WORKSPACE_TYPES_TUPLE).size).toBe(
      WORKSPACE_TYPES_TUPLE.length,
    );
  });
});
