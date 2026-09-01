import { beforeEach, describe, expect, it, vi } from "vitest";

import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";

const { createErrorMock, workspacesServiceMock } = vi.hoisted(() => ({
  createErrorMock: vi.fn((error: unknown) => error),
  workspacesServiceMock: {
    getById: vi.fn(),
  },
}));

vi.mock("#imports", () => ({
  createError: createErrorMock,
}));

vi.mock("~~/server/services/workspaces/index.js", () => ({
  default: workspacesServiceMock,
}));

describe("ensureUserOwnWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when workspace belongs to the user", async () => {
    workspacesServiceMock.getById.mockResolvedValue({
      data: {
        userId: "user-id",
      },
    });

    await expect(
      ensureUserOwnWorkspace("user-id", "workspace-id"),
    ).resolves.toBeUndefined();

    expect(workspacesServiceMock.getById).toHaveBeenCalledWith("workspace-id", [
      "userId",
    ]);
    expect(createErrorMock).not.toHaveBeenCalled();
  });

  it("throws 404 when workspace belongs to another user", async () => {
    workspacesServiceMock.getById.mockResolvedValue({
      data: {
        userId: "another-user-id",
      },
    });

    await expect(
      ensureUserOwnWorkspace("user-id", "workspace-id"),
    ).rejects.toEqual({
      status: 404,
      statusText: "Workspace not found",
    });
  });

  it("throws 404 when workspace does not exist", async () => {
    workspacesServiceMock.getById.mockResolvedValue({
      data: undefined,
    });

    await expect(
      ensureUserOwnWorkspace("user-id", "workspace-id"),
    ).rejects.toEqual({
      status: 404,
      statusText: "Workspace not found",
    });
  });
});
