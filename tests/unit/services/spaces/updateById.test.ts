/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { SpaceDataToUpdate } from "~~/shared/types/spaces/core.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/spaces/__updateById.js";

// A space type without registered settings. The type value is not part
// of the current SPACE_TYPES enum, so a widening cast is required
const TYPE_WITHOUT_SETTINGS = "type-without-settings" as DbSpace["type"];

const {
  BaseSettingsRepositoryMock,
  NotesSettingsRepositoryMock,
  spacesRepositoryMock,
} = vi.hoisted(() => ({
  BaseSettingsRepositoryMock: {
    runUpdateBySpaceIdTransaction: vi.fn(),
  },
  NotesSettingsRepositoryMock: {
    runUpdateBySpaceIdTransaction: vi.fn(),
  },
  spacesRepositoryMock: {
    updateById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/baseSettings/index.js", () => ({
  default: BaseSettingsRepositoryMock,
}));

vi.mock("~~/server/repositories/spaces/settings/_.js", async () => {
  const { SPACE_TYPES } = await import("~~/shared/constants/spaces/types.js");

  return {
    default: {
      [SPACE_TYPES.NOTES]: NotesSettingsRepositoryMock,
    },
  };
});

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

describe("spaces service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    spacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("sets updatedAt when it is not provided and doesn't update settings", async () => {
    spacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await updateById(
      "space-id",
      {
        name: "new name",
      },
      "notes",
    );

    const toUpdate = spacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | SpaceDataToUpdate
      | undefined;
    expect(toUpdate?.name).toBe("new name");
    expect(toUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // No settings update callback when no settings fields are provided
    expect(spacesRepositoryMock.updateById.mock.calls[0]?.[2]).toBeUndefined();
    // No base settings update callback when no base settings fields are
    // provided
    expect(spacesRepositoryMock.updateById.mock.calls[0]?.[3]).toBeUndefined();
    expect(
      NotesSettingsRepositoryMock.runUpdateBySpaceIdTransaction,
    ).not.toHaveBeenCalled();
    expect(
      BaseSettingsRepositoryMock.runUpdateBySpaceIdTransaction,
    ).not.toHaveBeenCalled();

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("keeps provided updatedAt", async () => {
    spacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await updateById(
      "space-id",
      {
        name: "new name",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      "notes",
    );

    const toUpdate = spacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | SpaceDataToUpdate
      | undefined;
    expect(toUpdate?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("updates settings via settings repository within the same transaction", async () => {
    spacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
    const tx = {
      tx: true,
    };

    const result = await updateById(
      "space-id",
      {
        settings: {
          progressBar: true,
        },
      },
      "notes",
    );

    // Settings are not passed to the spaces repository
    const toUpdate = spacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | SpaceDataToUpdate
      | undefined;
    expect(toUpdate?.settings).toBeUndefined();
    expect(toUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // Settings update callback is passed and calls the settings repository
    // with the transaction
    const runSettingsUpdate =
      spacesRepositoryMock.updateById.mock.calls[0]?.[2];
    expect(runSettingsUpdate).toBeTypeOf("function");
    await (runSettingsUpdate as (tx: unknown) => Promise<unknown>)(tx);
    expect(
      NotesSettingsRepositoryMock.runUpdateBySpaceIdTransaction,
    ).toHaveBeenCalledWith(tx, "space-id", {
      progressBar: true,
    });

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("updates baseSettings via base settings repository within the same transaction", async () => {
    spacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });
    const tx = {
      tx: true,
    };

    const result = await updateById(
      "space-id",
      {
        baseSettings: {
          pinned: true,
        },
      },
      "notes",
    );

    // Base settings are not passed to the spaces repository
    const toUpdate = spacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | SpaceDataToUpdate
      | undefined;
    expect(toUpdate?.baseSettings).toBeUndefined();
    expect(toUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    // Base settings update callback is passed and calls the base settings
    // repository with the transaction
    const runBaseSettingsUpdate =
      spacesRepositoryMock.updateById.mock.calls[0]?.[3];
    expect(runBaseSettingsUpdate).toBeTypeOf("function");
    await (runBaseSettingsUpdate as (tx: unknown) => Promise<unknown>)(tx);
    expect(
      BaseSettingsRepositoryMock.runUpdateBySpaceIdTransaction,
    ).toHaveBeenCalledWith(tx, "space-id", {
      pinned: true,
    });

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("passes no settings update callback for space type without settings", async () => {
    spacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await updateById(
      "space-id",
      {
        name: "new name",
        settings: {
          progressBar: true,
        },
      },
      TYPE_WITHOUT_SETTINGS,
    );

    const toUpdate = spacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | SpaceDataToUpdate
      | undefined;
    expect(toUpdate?.name).toBe("new name");
    expect(toUpdate?.settings).toBeUndefined();
    expect(spacesRepositoryMock.updateById.mock.calls[0]?.[2]).toBeUndefined();
    expect(
      NotesSettingsRepositoryMock.runUpdateBySpaceIdTransaction,
    ).not.toHaveBeenCalled();
  });

  it("returns repository error as is", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    spacesRepositoryMock.updateById.mockResolvedValue({
      error,
    });

    const result = await updateById(
      "space-id",
      {
        name: "new name",
      },
      "notes",
    );

    expect(result).toEqual({
      error,
    });
  });
});
