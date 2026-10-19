import { beforeEach, describe, expect, it, vi } from "vitest";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import ensureWorkspaceType from "~~/server/guards/ensureWorkspaceType.js";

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

describe("ensureWorkspaceType", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes when the workspace has the expected type", async () => {
    workspacesServiceMock.getById.mockResolvedValue({
      data: {
        type: WORKSPACE_TYPES.NOTES,
      },
    });

    await expect(
      ensureWorkspaceType("workspace-id", WORKSPACE_TYPES.NOTES),
    ).resolves.toBeUndefined();

    expect(workspacesServiceMock.getById).toHaveBeenCalledWith("workspace-id", [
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
      "a missing workspace",
      undefined,
    ],
  ])("throws 404 for %s", async (_name, type) => {
    workspacesServiceMock.getById.mockResolvedValue({
      data: type
        ? {
            type,
          }
        : undefined,
    });

    await expect(
      ensureWorkspaceType("workspace-id", WORKSPACE_TYPES.NOTES),
    ).rejects.toEqual({
      status: 404,
      statusText: "Workspace not found",
    });
  });
});
