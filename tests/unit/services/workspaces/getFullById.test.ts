import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbWorkspace } from "~~/server/types/workspaces/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getFullById from "~~/server/services/workspaces/__getFullById.js";

const {
  BaseSettingsRepositoryMock,
  notesRepositoryMock,
  NotesSettingsRepositoryMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  BaseSettingsRepositoryMock: {
    getByWorkspaceId: vi.fn(),
  },
  notesRepositoryMock: {
    getByWorkspaceId: vi.fn(),
  },
  NotesSettingsRepositoryMock: {
    getByWorkspaceId: vi.fn(),
  },
  workspacesRepositoryMock: {
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/baseSettings/index.js", () => ({
  default: BaseSettingsRepositoryMock,
}));

vi.mock(
  "~~/server/repositories/workspaces/values/__getValuesByWorkspaceId.js",
  async () => {
    const { WORKSPACE_TYPES } = await import(
      "~~/shared/constants/workspaces/types.js"
    );

    return {
      default: {
        [WORKSPACE_TYPES.NOTES]: notesRepositoryMock.getByWorkspaceId,
      },
    };
  },
);

vi.mock("~~/server/repositories/workspaces/settings/_.js", async () => {
  const { WORKSPACE_TYPES } = await import(
    "~~/shared/constants/workspaces/types.js"
  );

  return {
    default: {
      [WORKSPACE_TYPES.NOTES]: NotesSettingsRepositoryMock,
    },
  };
});

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

const __createBaseWorkspace = (
  overrides: Partial<DbWorkspace> = {},
): DbWorkspace =>
  ({
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "workspace-id",
    name: "workspace",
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
    BaseSettingsRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: {
        pinned: false,
        workspaceId: "workspace-id",
      },
    });
    NotesSettingsRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: {
        defaultExpanded: true,
        deleteNoteValuesWithoutConfirm: false,
        deleteNotesWithoutConfirm: false,
        progressBar: false,
        workspaceId: "workspace-id",
      },
    });
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [],
    });
  });

  it("returns workspace error as is without fetching base settings, settings and values", async () => {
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
    expect(BaseSettingsRepositoryMock.getByWorkspaceId).not.toHaveBeenCalled();
    expect(NotesSettingsRepositoryMock.getByWorkspaceId).not.toHaveBeenCalled();
    expect(notesRepositoryMock.getByWorkspaceId).not.toHaveBeenCalled();
  });

  it("returns base settings error as is without fetching settings and values", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    BaseSettingsRepositoryMock.getByWorkspaceId.mockResolvedValue({
      error,
    });

    const result = await getFullById("workspace-id");

    expect(result).toEqual({
      error,
    });
    expect(NotesSettingsRepositoryMock.getByWorkspaceId).not.toHaveBeenCalled();
    expect(notesRepositoryMock.getByWorkspaceId).not.toHaveBeenCalled();
  });

  it("returns settings error as is without fetching values", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    NotesSettingsRepositoryMock.getByWorkspaceId.mockResolvedValue({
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

  it("returns workspace with its settings and values on success", async () => {
    const notes = [
      {
        afterId: null,
        createdAt: "2026-09-01T00:00:00.000Z",
        id: "note-id",
        name: "note",
        updatedAt: "2026-09-01T00:00:00.000Z",
        values: [],
        workspaceId: "workspace-id",
      },
    ];
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: notes,
    });

    const result = await getFullById("workspace-id");

    expect(BaseSettingsRepositoryMock.getByWorkspaceId).toHaveBeenCalledWith(
      "workspace-id",
    );
    expect(NotesSettingsRepositoryMock.getByWorkspaceId).toHaveBeenCalledWith(
      "workspace-id",
    );
    expect(notesRepositoryMock.getByWorkspaceId).toHaveBeenCalledWith(
      "workspace-id",
    );
    expect(result).toEqual({
      data: {
        ...__createBaseWorkspace(),
        baseSettings: {
          pinned: false,
        },
        settings: {
          defaultExpanded: true,
          deleteNoteValuesWithoutConfirm: false,
          deleteNotesWithoutConfirm: false,
          progressBar: false,
        },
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
        baseSettings: {
          pinned: false,
        },
        settings: {
          defaultExpanded: true,
          deleteNoteValuesWithoutConfirm: false,
          deleteNotesWithoutConfirm: false,
          progressBar: false,
        },
        values: [],
      },
    });
  });
});
