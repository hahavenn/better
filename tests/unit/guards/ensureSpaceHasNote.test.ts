/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureSpaceHasNote from "~~/server/guards/ensureSpaceHasNote.js";

const { createErrorMock, notesServiceMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  notesServiceMock: {
    getById: vi.fn(),
  },
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
}));

vi.mock("~~/server/services/spaces/values/notes/index.js", () => ({
  default: notesServiceMock,
}));

describe("ensureSpaceHasNote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when note belongs to the space", async () => {
    notesServiceMock.getById.mockResolvedValue({
      data: {
        spaceId: "space-id",
      },
    });

    await expect(
      ensureSpaceHasNote("note-id", "space-id"),
    ).resolves.toBeUndefined();

    expect(notesServiceMock.getById).toHaveBeenCalledWith("note-id", [
      "spaceId",
    ]);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 404 when note belongs to another space", async () => {
    notesServiceMock.getById.mockResolvedValue({
      data: {
        spaceId: "another-space-id",
      },
    });

    await expect(ensureSpaceHasNote("note-id", "space-id")).rejects.toEqual({
      status: 404,
      statusText: "Note not found",
    });
  });

  it("throws 404 when note does not exist", async () => {
    notesServiceMock.getById.mockResolvedValue({
      data: undefined,
    });

    await expect(ensureSpaceHasNote("note-id", "space-id")).rejects.toEqual({
      status: 404,
      statusText: "Note not found",
    });
  });
});
