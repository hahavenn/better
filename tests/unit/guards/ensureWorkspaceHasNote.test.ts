import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

const { createErrorMock, notesServiceMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  notesServiceMock: {
    getById: vi.fn(),
  },
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
}));

vi.mock("~~/server/services/workspaces/values/notes/index.js", () => ({
  default: notesServiceMock,
}));

describe("ensureWorkspaceHasNote", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when note belongs to the workspace", async () => {
    notesServiceMock.getById.mockResolvedValue({
      data: {
        workspaceId: "workspace-id",
      },
    });

    await expect(
      ensureWorkspaceHasNote("note-id", "workspace-id"),
    ).resolves.toBeUndefined();

    expect(notesServiceMock.getById).toHaveBeenCalledWith("note-id", [
      "workspaceId",
    ]);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 404 when note belongs to another workspace", async () => {
    notesServiceMock.getById.mockResolvedValue({
      data: {
        workspaceId: "another-workspace-id",
      },
    });

    await expect(
      ensureWorkspaceHasNote("note-id", "workspace-id"),
    ).rejects.toEqual({
      status: 404,
      statusText: "Note not found",
    });
  });

  it("throws 404 when note does not exist", async () => {
    notesServiceMock.getById.mockResolvedValue({
      data: undefined,
    });

    await expect(
      ensureWorkspaceHasNote("note-id", "workspace-id"),
    ).rejects.toEqual({
      status: 404,
      statusText: "Note not found",
    });
  });
});
