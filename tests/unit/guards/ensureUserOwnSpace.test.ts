/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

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

describe("ensureUserOwnSpace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when space belongs to the user", async () => {
    spacesServiceMock.getById.mockResolvedValue({
      data: {
        userId: "user-id",
      },
    });

    await expect(
      ensureUserOwnSpace("user-id", "space-id"),
    ).resolves.toBeUndefined();

    expect(spacesServiceMock.getById).toHaveBeenCalledWith("space-id", [
      "userId",
    ]);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 404 when space belongs to another user", async () => {
    spacesServiceMock.getById.mockResolvedValue({
      data: {
        userId: "another-user-id",
      },
    });

    await expect(ensureUserOwnSpace("user-id", "space-id")).rejects.toEqual({
      status: 404,
      statusText: "Space not found",
    });
  });

  it("throws 404 when space does not exist", async () => {
    spacesServiceMock.getById.mockResolvedValue({
      data: undefined,
    });

    await expect(ensureUserOwnSpace("user-id", "space-id")).rejects.toEqual({
      status: 404,
      statusText: "Space not found",
    });
  });
});
