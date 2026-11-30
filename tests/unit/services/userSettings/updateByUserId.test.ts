/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateByUserId from "~~/server/services/userSettings/__updateByUserId.js";

const { userSettingsRepositoryMock } = vi.hoisted(() => ({
  userSettingsRepositoryMock: {
    updateByUserId: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/userSettings/index.js", () => ({
  default: userSettingsRepositoryMock,
}));

describe("userSettings service updateByUserId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates and returns public settings without the user ID", async () => {
    userSettingsRepositoryMock.updateByUserId.mockResolvedValue({
      data: {
        acknowledgedSpaceTutorials: [
          "notes",
        ],
        animationsDisabled: true,
        infoToastsEnabled: false,
        successToastsEnabled: false,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
        userId: "user-id",
      },
    });

    await expect(
      updateByUserId("user-id", {
        animationsDisabled: true,
      }),
    ).resolves.toEqual({
      data: {
        acknowledgedSpaceTutorials: [
          "notes",
        ],
        animationsDisabled: true,
        infoToastsEnabled: false,
        successToastsEnabled: false,
        themePalette: "neutral",
        uploadsAutoExpandEnabled: true,
      },
    });
    expect(userSettingsRepositoryMock.updateByUserId).toHaveBeenCalledWith(
      "user-id",
      {
        animationsDisabled: true,
      },
    );
  });

  it.each([
    "forest",
    "random",
  ] as const)(
    "forwards a %s preference without changing other settings",
    async (themePalette) => {
      const publicSettings = {
        acknowledgedSpaceTutorials: [],
        animationsDisabled: false,
        infoToastsEnabled: true,
        successToastsEnabled: true,
        themePalette,
        uploadsAutoExpandEnabled: true,
      };
      userSettingsRepositoryMock.updateByUserId.mockResolvedValue({
        data: {
          ...publicSettings,
          userId: "user-id",
        },
      });
      await expect(
        updateByUserId("user-id", {
          themePalette,
        }),
      ).resolves.toEqual({
        data: publicSettings,
      });
      expect(
        userSettingsRepositoryMock.updateByUserId,
      ).toHaveBeenCalledExactlyOnceWith("user-id", {
        themePalette,
      });
    },
  );

  it("returns repository errors as is", async () => {
    const error = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Try again later",
    });
    userSettingsRepositoryMock.updateByUserId.mockResolvedValue({
      error,
    });

    await expect(
      updateByUserId("user-id", {
        animationsDisabled: false,
      }),
    ).resolves.toEqual({
      error,
    });
  });
});
