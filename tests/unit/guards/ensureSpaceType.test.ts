/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import ensureSpaceType from "~~/server/guards/ensureSpaceType.js";

const { createErrorMock, spacesServiceMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  spacesServiceMock: {
    getById: vi.fn(),
  },
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
}));

vi.mock("~~/server/services/spaces/index.js", () => ({
  default: spacesServiceMock,
}));

describe("ensureSpaceType", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when the space has the expected type", async () => {
    spacesServiceMock.getById.mockResolvedValue({
      data: {
        type: SPACE_TYPES.NOTES,
      },
    });

    await expect(
      ensureSpaceType("space-id", SPACE_TYPES.NOTES),
    ).resolves.toBeUndefined();

    expect(spacesServiceMock.getById).toHaveBeenCalledWith("space-id", [
      "type",
    ]);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      "a different type",
      "another-type",
    ],
    [
      "a missing space",
      undefined,
    ],
  ])("throws 404 for %s", async (_name, type) => {
    spacesServiceMock.getById.mockResolvedValue({
      data: type
        ? {
            type,
          }
        : undefined,
    });

    await expect(
      ensureSpaceType("space-id", SPACE_TYPES.NOTES),
    ).rejects.toEqual({
      status: 404,
      statusText: "Space not found",
    });
  });
});
