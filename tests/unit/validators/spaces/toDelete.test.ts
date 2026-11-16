/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

describe("SpacesValidator.toDelete", () => {
  it("accepts a missing body", () => {
    expect(SpacesValidator.toDelete(undefined)).toStrictEqual({
      data: {},
      success: true,
    });
  });

  it("accepts a password", () => {
    expect(
      SpacesValidator.toDelete({
        password: "current-password",
      }),
    ).toStrictEqual({
      data: {
        password: "current-password",
      },
      success: true,
    });
  });

  it("rejects an unexpected property", () => {
    expect(
      SpacesValidator.toDelete({
        password: "current-password",
        protected: true,
      }).success,
    ).toBe(false);
  });
});
