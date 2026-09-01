import { beforeEach, describe, expect, it, vi } from "vitest";

import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/workspaces/__updateById.js";

const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const { workspacesRepositoryMock } = vi.hoisted(() => ({
  workspacesRepositoryMock: {
    updateById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

describe("workspaces service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sets updatedAt when it is not provided", async () => {
    workspacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await updateById("workspace-id", {
      name: "new name",
    });

    const toUpdate = workspacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | WorkspaceDataToUpdate
      | undefined;
    expect(toUpdate?.name).toBe("new name");
    expect(toUpdate?.updatedAt).toMatch(ISO_DATETIME_REGEX);

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("keeps provided updatedAt", async () => {
    workspacesRepositoryMock.updateById.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await updateById("workspace-id", {
      name: "new name",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    const toUpdate = workspacesRepositoryMock.updateById.mock.calls[0]?.[1] as
      | WorkspaceDataToUpdate
      | undefined;
    expect(toUpdate?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("returns repository error as is", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    workspacesRepositoryMock.updateById.mockResolvedValue({
      error,
    });

    const result = await updateById("workspace-id", {
      name: "new name",
    });

    expect(result).toEqual({
      error,
    });
  });
});
