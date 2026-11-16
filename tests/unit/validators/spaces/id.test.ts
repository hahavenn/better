/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

const VALID_SPACE_ID = "0b9287fc-6fab-4d05-a30d-259fc7b7e98d";

describe("SpacesValidator.id", () => {
  it("returns validated space id", () => {
    expect(SpacesValidator.id(VALID_SPACE_ID)).toStrictEqual({
      data: VALID_SPACE_ID,
    });
  });

  it.each([
    [
      "undefined",
      undefined,
    ],
    [
      "null",
      null,
    ],
    [
      "string",
      "not-a-uuid",
    ],
    [
      "number",
      5,
    ],
    [
      "boolean",
      true,
    ],
    [
      "object",
      {},
    ],
  ])("returns error for %s", (_name, value) => {
    expect(SpacesValidator.id(value)).toStrictEqual({
      error: expect.any(String),
    });
  });

  it("returns schema error message for non-uuid string", () => {
    expect(SpacesValidator.id("not-a-uuid")).toStrictEqual({
      error: "Space's id must be uuid v4 string",
    });
  });

  it("returns error for uuid of wrong version", () => {
    expect(
      SpacesValidator.id("3fa85f64-5717-1562-b3fc-2c963f66afa6"),
    ).toStrictEqual({
      error: "Space's id must be uuid v4 string",
    });
  });
});
