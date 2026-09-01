import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbWorkspace } from "~~/server/types/workspaces.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getById from "~~/server/services/workspaces/__getById.js";

const { workspacesRepositoryMock } = vi.hoisted(() => ({
  workspacesRepositoryMock: {
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

const __createBaseWorkspace = (
  overrides: Partial<DbWorkspace> = {},
): DbWorkspace =>
  ({
    afterId: null,
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "workspace-id",
    name: "workspace",
    progressBar: false,
    type: "notes",
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
    ...overrides,
  }) as DbWorkspace;

describe("workspaces service getById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository without toReturn and passes data through", async () => {
    const workspace = __createBaseWorkspace();
    workspacesRepositoryMock.getById.mockResolvedValue({
      data: workspace,
    });

    const result = await getById("workspace-id");

    expect(workspacesRepositoryMock.getById).toHaveBeenCalledWith(
      "workspace-id",
    );
    expect(workspacesRepositoryMock.getById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: workspace,
    });
  });

  it("delegates toReturn to repository when provided", async () => {
    const partial = {
      id: "workspace-id",
    };
    workspacesRepositoryMock.getById.mockResolvedValue({
      data: partial,
    });

    const result = await getById("workspace-id", [
      "id",
      "name",
    ]);

    expect(workspacesRepositoryMock.getById).toHaveBeenCalledWith(
      "workspace-id",
      [
        "id",
        "name",
      ],
    );
    expect(result).toEqual({
      data: partial,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.NOT_FOUND,
      message: "Workspace not found",
    };
    workspacesRepositoryMock.getById.mockResolvedValue({
      error,
    });

    const result = await getById("workspace-id");

    expect(result).toEqual({
      error,
    });
  });
});
