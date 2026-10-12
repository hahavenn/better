import { describe, expect, it } from "vitest";

import UsersValidator from "~~/shared/validators/users/index.js";

describe("users settingsUpdate validator", () => {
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

  it("rejects unexpected properties", () => {
    expect(
      UsersValidator.settingsUpdate({
        animationsDisabled: true,
        unexpected: true,
      }).success,
    ).toBe(false);
  });
});
