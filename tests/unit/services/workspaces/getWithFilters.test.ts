import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNotesSettings } from "~~/server/types/workspaces/settings/notes.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getWithFilters from "~~/server/services/workspaces/__getWithFilters.js";

const { NotesSettingsRepositoryMock, workspacesRepositoryMock } = vi.hoisted(
  () => ({
    NotesSettingsRepositoryMock: {
      getByWorkspaceIds: vi.fn(),
    },
    workspacesRepositoryMock: {
      getWithFilters: vi.fn(),
    },
  }),
);

vi.mock("~~/server/repositories/workspaces/settings/_.js", () => ({
  default: {
    [WORKSPACE_TYPES.NOTES]: NotesSettingsRepositoryMock,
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
    type: "notes",
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
    ...overrides,
  }) as DbWorkspace;

// A workspace of a type without registered settings. The type value is not
// part of the current WORKSPACE_TYPES enum, so a widening cast is required
const __createWorkspaceWithoutSettings = (): DbWorkspace =>
  ({
    ...__createBaseWorkspace(),
    id: "kanban-workspace-id",
    type: "kanban",
  }) as unknown as DbWorkspace;

describe("workspaces service getWithFilters", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    NotesSettingsRepositoryMock.getByWorkspaceIds.mockResolvedValue({
      data: [
        {
          progressBar: false,
          workspaceId: "workspace-id",
        },
      ] satisfies DbNotesSettings[],
    });
  });

  it("delegates userId without filters, passes filters as second argument and merges settings", async () => {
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
    expect(NotesSettingsRepositoryMock.getByWorkspaceIds).toHaveBeenCalledWith([
      "workspace-id",
    ]);
    expect(result).toEqual({
      data: [
        {
          ...__createBaseWorkspace(),
          settings: {
            progressBar: false,
          },
        },
      ],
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
    expect(
      NotesSettingsRepositoryMock.getByWorkspaceIds,
    ).not.toHaveBeenCalled();
    expect(result).toEqual({
      data: [],
    });
  });

  it("returns workspaces of types without settings with null settings without fetching", async () => {
    const workspaceWithoutSettings = __createWorkspaceWithoutSettings();
    workspacesRepositoryMock.getWithFilters.mockResolvedValue({
      data: [
        workspaceWithoutSettings,
      ],
    });

    const result = await getWithFilters("user-id");

    expect(
      NotesSettingsRepositoryMock.getByWorkspaceIds,
    ).not.toHaveBeenCalled();
    expect(result).toEqual({
      data: [
        {
          ...workspaceWithoutSettings,
          settings: null,
        },
      ],
    });
  });

  it("fetches settings only for workspace types with settings and merges them", async () => {
    const notesWorkspace = __createBaseWorkspace();
    const workspaceWithoutSettings = __createWorkspaceWithoutSettings();
    workspacesRepositoryMock.getWithFilters.mockResolvedValue({
      data: [
        notesWorkspace,
        workspaceWithoutSettings,
      ],
    });

    const result = await getWithFilters("user-id");

    expect(NotesSettingsRepositoryMock.getByWorkspaceIds).toHaveBeenCalledWith([
      "workspace-id",
    ]);
    expect(result).toEqual({
      data: [
        {
          ...notesWorkspace,
          settings: {
            progressBar: false,
          },
        },
        {
          ...workspaceWithoutSettings,
          settings: null,
        },
      ],
    });
  });

  it("returns fatal error when notes workspace has no settings row", async () => {
    workspacesRepositoryMock.getWithFilters.mockResolvedValue({
      data: [
        __createBaseWorkspace(),
      ],
    });
    NotesSettingsRepositoryMock.getByWorkspaceIds.mockResolvedValue({
      data: [],
    });

    const result = await getWithFilters("user-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });

  it("passes workspaces repository error through", async () => {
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
    expect(
      NotesSettingsRepositoryMock.getByWorkspaceIds,
    ).not.toHaveBeenCalled();
  });

  it("passes settings repository error through", async () => {
    workspacesRepositoryMock.getWithFilters.mockResolvedValue({
      data: [
        __createBaseWorkspace(),
      ],
    });
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    NotesSettingsRepositoryMock.getByWorkspaceIds.mockResolvedValue({
      error,
    });

    const result = await getWithFilters("user-id");

    expect(result).toEqual({
      error,
    });
  });
});
