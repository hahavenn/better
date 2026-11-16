/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbSpaceWithBaseSettings } from "~~/server/types/spaces/index.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getWithFilters from "~~/server/services/spaces/__getWithFilters.js";

const { spacesRepositoryMock } = vi.hoisted(() => ({
  spacesRepositoryMock: {
    getWithFilters: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

const __createBaseSpace = (
  overrides: Partial<DbSpaceWithBaseSettings> = {},
): DbSpaceWithBaseSettings =>
  ({
    baseSettings: {
      deleteRequiresPassword: false,
      pinned: false,
      spaceId: "space-id",
    },
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "space-id",
    name: "space",
    type: "notes",
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
    ...overrides,
  }) as DbSpaceWithBaseSettings;

describe("spaces service getWithFilters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates userId without filters and passes data through", async () => {
    const spaces = [
      __createBaseSpace(),
    ];
    spacesRepositoryMock.getWithFilters.mockResolvedValue({
      data: spaces,
    });

    const result = await getWithFilters("user-id");

    // The service always passes filters as the second argument
    // (undefined when not provided)
    expect(spacesRepositoryMock.getWithFilters).toHaveBeenCalledWith(
      "user-id",
      undefined,
    );
    expect(spacesRepositoryMock.getWithFilters).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: spaces,
    });
  });

  it("delegates filters to repository when provided", async () => {
    spacesRepositoryMock.getWithFilters.mockResolvedValue({
      data: [],
    });

    const result = await getWithFilters("user-id", {
      type: SPACE_TYPES.NOTES,
    });

    expect(spacesRepositoryMock.getWithFilters).toHaveBeenCalledWith(
      "user-id",
      {
        type: SPACE_TYPES.NOTES,
      },
    );
    expect(result).toEqual({
      data: [],
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    spacesRepositoryMock.getWithFilters.mockResolvedValue({
      error,
    });

    const result = await getWithFilters("user-id");

    expect(result).toEqual({
      error,
    });
  });
});
