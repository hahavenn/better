/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { describe, expect, it } from "vitest";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

describe("SpacesValidator.deletionProtection", () => {
  it("accepts enabling without a password", () => {
    expect(
      SpacesValidator.deletionProtection({
        enabled: true,
      }),
    ).toStrictEqual({
      data: {
        enabled: true,
      },
      success: true,
    });
  });

  it("accepts disabling with a password", () => {
    expect(
      SpacesValidator.deletionProtection({
        enabled: false,
        password: "current-password",
      }),
    ).toStrictEqual({
      data: {
        enabled: false,
        password: "current-password",
      },
      success: true,
    });
  });

  it("rejects disabling without a password", () => {
    expect(
      SpacesValidator.deletionProtection({
        enabled: false,
      }).success,
    ).toBe(false);
  });

  it("rejects a password when enabling", () => {
    expect(
      SpacesValidator.deletionProtection({
        enabled: true,
        password: "current-password",
      }).success,
    ).toBe(false);
  });
});
