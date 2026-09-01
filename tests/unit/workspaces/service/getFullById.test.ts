import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbWorkspace } from "~~/server/types/workspaces.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getFullById from "~~/server/services/workspaces/__getFullById.js";

const { notesRepositoryMock, workspacesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    getByWorkspaceId: vi.fn(),
  },
  workspacesRepositoryMock: {
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/notes/index.js", () => ({
  default: notesRepositoryMock,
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

describe("workspaces service getFullById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    workspacesRepositoryMock.getById.mockResolvedValue({
      data: __createBaseWorkspace(),
    });
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [],
    });
  });

  it("returns workspace error as is without fetching values", async () => {
    const error = {
      code: CustomError.codes.NOT_FOUND,
      message: "Workspace not found",
    };
    workspacesRepositoryMock.getById.mockResolvedValue({
      error,
    });

    const result = await getFullById("workspace-id");

    expect(result).toEqual({
      error,
    });
    expect(notesRepositoryMock.getByWorkspaceId).not.toHaveBeenCalled();
  });

  it("returns values error as is", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      error,
    });

    const result = await getFullById("workspace-id");

    expect(result).toEqual({
      error,
    });
  });

  it("returns workspace with its values on success", async () => {
    const notes = [
      {
        afterId: null,
        id: "note-id",
        name: "note",
        values: [],
        workspaceId: "workspace-id",
      },
    ];
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: notes,
    });

    const result = await getFullById("workspace-id");

    expect(notesRepositoryMock.getByWorkspaceId).toHaveBeenCalledWith(
      "workspace-id",
    );
    expect(result).toEqual({
      data: {
        ...__createBaseWorkspace(),
        values: notes,
      },
    });
  });

  it("returns empty values when repository returns no data", async () => {
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: undefined,
    });

    const result = await getFullById("workspace-id");

    expect(result).toEqual({
      data: {
        ...__createBaseWorkspace(),
        values: [],
      },
    });
  });
});
