/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import SpacesHelper from "~~/shared/helpers/spaces/index.js";

describe("SpacesHelper.getType", () => {
  it("returns space type for space with valid type", () => {
    expect(
      SpacesHelper.getType({
        type: "notes",
      }),
    ).toBe("notes");
  });

  it("returns null for space with unknown type", () => {
    expect(
      SpacesHelper.getType({
        type: "unknown",
      }),
    ).toBe(null);
  });

  it("returns null for space without type", () => {
    expect(SpacesHelper.getType({})).toBe(null);
  });

  it.each([
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
    [
      "null",
      null,
    ],
    [
      "object",
      {
        nested: true,
      },
    ],
  ])("returns null when type is %s", (_name, type) => {
    expect(
      SpacesHelper.getType({
        type,
      }),
    ).toBe(null);
  });

  it.each([
    [
      "null",
      null,
    ],
    [
      "undefined",
      undefined,
    ],
    [
      "string",
      "notes space",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
  ])("returns null for %s as space", (_name, space) => {
    expect(SpacesHelper.getType(space)).toBe(null);
  });
});
