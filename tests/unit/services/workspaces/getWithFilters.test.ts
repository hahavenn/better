import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbWorkspaceWithBaseSettings } from "~~/server/types/workspaces/index.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getWithFilters from "~~/server/services/workspaces/__getWithFilters.js";

const { workspacesRepositoryMock } = vi.hoisted(() => ({
  workspacesRepositoryMock: {
    getWithFilters: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

const __createBaseWorkspace = (
  overrides: Partial<DbWorkspaceWithBaseSettings> = {},
): DbWorkspaceWithBaseSettings =>
  ({
    baseSettings: {
      pinned: false,
      workspaceId: "workspace-id",
    },
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "workspace-id",
    name: "workspace",
    type: "notes",
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
    ...overrides,
  }) as DbWorkspaceWithBaseSettings;

describe("workspaces service getWithFilters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates userId without filters and passes data through", async () => {
    const workspaces = [
      __createBaseWorkspace(),
    ];
    workspacesRepositoryMock.getWithFilters.mockResolvedValue({
      data: workspaces,
    });

    const result = await getWithFilters("user-id");

    // The service always passes filters as the second argument
    // (undefined when not provided)
    expect(workspacesRepositoryMock.getWithFilters).toHaveBeenCalledWith(
      "user-id",
      undefined,
    );
    expect(workspacesRepositoryMock.getWithFilters).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: workspaces,
    });
  });

  it("delegates filters to repository when provided", async () => {
    workspacesRepositoryMock.getWithFilters.mockResolvedValue({
      data: [],
    });

    const result = await getWithFilters("user-id", {
      type: WORKSPACE_TYPES.NOTES,
    });

    expect(workspacesRepositoryMock.getWithFilters).toHaveBeenCalledWith(
      "user-id",
      {
        type: WORKSPACE_TYPES.NOTES,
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
    workspacesRepositoryMock.getWithFilters.mockResolvedValue({
      error,
    });

    const result = await getWithFilters("user-id");

    expect(result).toEqual({
      error,
    });
  });
});
