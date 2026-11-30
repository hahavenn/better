/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import getByUserId from "~~/server/services/userSettings/__getByUserId.js";

const { userSettingsRepositoryMock } = vi.hoisted(() => ({
  userSettingsRepositoryMock: {
    getByUserId: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/userSettings/index.js", () => ({
  default: userSettingsRepositoryMock,
}));

describe("userSettings service getByUserId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns public settings without the user ID", async () => {
    userSettingsRepositoryMock.getByUserId.mockResolvedValue({
      data: {
        acknowledgedSpaceTutorials: [
          "notes",
        ],
        animationsDisabled: true,
        infoToastsEnabled: false,
        successToastsEnabled: false,
        themePalette: "forest",
        uploadsAutoExpandEnabled: true,
        userId: "user-id",
      },
    });

    await expect(getByUserId("user-id")).resolves.toEqual({
      data: {
        acknowledgedSpaceTutorials: [
          "notes",
        ],
        animationsDisabled: true,
        infoToastsEnabled: false,
        successToastsEnabled: false,
        themePalette: "forest",
        uploadsAutoExpandEnabled: true,
      },
    });
    expect(userSettingsRepositoryMock.getByUserId).toHaveBeenCalledWith(
      "user-id",
    );
  });

  it("returns repository errors as is", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    userSettingsRepositoryMock.getByUserId.mockResolvedValue({
      error,
    });

    await expect(getByUserId("user-id")).resolves.toEqual({
      error,
    });
  });
});
