/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { describe, expect, it } from "vitest";

import UsersValidator from "~~/shared/validators/users/index.js";

describe("users settingsUpdate validator", () => {
  it("accepts acknowledged space tutorial types", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      UsersValidator.settingsUpdate({
        acknowledgedSpaceTutorials: [
          "notes",
        ],
      }),
    ).toMatchObject({
      data: {
        acknowledgedSpaceTutorials: [
          "notes",
        ],
      },
      success: true,
    });
  });

  it("rejects duplicate acknowledged space tutorial types", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      UsersValidator.settingsUpdate({
        acknowledgedSpaceTutorials: [
          "notes",
          "notes",
        ],
      }).success,
    ).toBe(false);
  });

  it("rejects an unknown acknowledged space tutorial type", {
    tags: [
      "spaces",
    ],
  }, () => {
    expect(
      UsersValidator.settingsUpdate({
        acknowledgedSpaceTutorials: [
          "unknown",
        ],
      }).success,
    ).toBe(false);
  });

  it("accepts an animation preference", () => {
    expect(
      UsersValidator.settingsUpdate({
        animationsDisabled: true,
      }),
    ).toMatchObject({
      data: {
        animationsDisabled: true,
      },
      success: true,
    });
  });

  it("accepts toast preferences", () => {
    expect(
      UsersValidator.settingsUpdate({
        infoToastsEnabled: false,
        successToastsEnabled: false,
      }),
    ).toMatchObject({
      data: {
        infoToastsEnabled: false,
        successToastsEnabled: false,
      },
      success: true,
    });
  });

  it("rejects an empty update", () => {
    expect(UsersValidator.settingsUpdate({}).success).toBe(false);
  });

  it("rejects a non-boolean animation preference", () => {
    expect(
      UsersValidator.settingsUpdate({
        animationsDisabled: "true",
      }).success,
    ).toBe(false);
  });

  it("rejects a non-boolean toast preference", () => {
    expect(
      UsersValidator.settingsUpdate({
        infoToastsEnabled: "false",
      }).success,
    ).toBe(false);
  });

  it("rejects unexpected properties", () => {
    expect(
      UsersValidator.settingsUpdate({
        animationsDisabled: true,
        unexpected: true,
      }).success,
    ).toBe(false);
  });
});
