/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbSpace } from "~~/server/types/spaces/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getById from "~~/server/services/spaces/__getById.js";

const { spacesRepositoryMock } = vi.hoisted(() => ({
  spacesRepositoryMock: {
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

const __createBaseSpace = (overrides: Partial<DbSpace> = {}): DbSpace =>
  ({
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "space-id",
    name: "space",
    type: "notes",
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
    ...overrides,
  }) as DbSpace;

describe("spaces service getById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository without toReturn and passes data through", async () => {
    const space = __createBaseSpace();
    spacesRepositoryMock.getById.mockResolvedValue({
      data: space,
    });

    const result = await getById("space-id");

    expect(spacesRepositoryMock.getById).toHaveBeenCalledWith("space-id");
    expect(spacesRepositoryMock.getById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: space,
    });
  });

  it("delegates toReturn to repository when provided", async () => {
    const partial = {
      id: "space-id",
    };
    spacesRepositoryMock.getById.mockResolvedValue({
      data: partial,
    });

    const result = await getById("space-id", [
      "id",
      "name",
    ]);

    expect(spacesRepositoryMock.getById).toHaveBeenCalledWith("space-id", [
      "id",
      "name",
    ]);
    expect(result).toEqual({
      data: partial,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.NOT_FOUND,
      message: "Space not found",
    };
    spacesRepositoryMock.getById.mockResolvedValue({
      error,
    });

    const result = await getById("space-id");

    expect(result).toEqual({
      error,
    });
  });
});
