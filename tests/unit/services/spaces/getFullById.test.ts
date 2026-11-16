/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbSpace } from "~~/server/types/spaces/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getFullById from "~~/server/services/spaces/__getFullById.js";

const {
  BaseSettingsRepositoryMock,
  notesRepositoryMock,
  NotesSettingsRepositoryMock,
  spacesRepositoryMock,
} = vi.hoisted(() => ({
  BaseSettingsRepositoryMock: {
    getBySpaceId: vi.fn(),
  },
  notesRepositoryMock: {
    getBySpaceId: vi.fn(),
  },
  NotesSettingsRepositoryMock: {
    getBySpaceId: vi.fn(),
  },
  spacesRepositoryMock: {
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/baseSettings/index.js", () => ({
  default: BaseSettingsRepositoryMock,
}));

vi.mock(
  "~~/server/repositories/spaces/values/__getValuesBySpaceId.js",
  async () => {
    const { SPACE_TYPES } = await import("~~/shared/constants/spaces/types.js");

    return {
      default: {
        [SPACE_TYPES.NOTES]: notesRepositoryMock.getBySpaceId,
      },
    };
  },
);

vi.mock("~~/server/repositories/spaces/settings/_.js", async () => {
  const { SPACE_TYPES } = await import("~~/shared/constants/spaces/types.js");

  return {
    default: {
      [SPACE_TYPES.NOTES]: NotesSettingsRepositoryMock,
    },
  };
});

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

const __createBaseSpace = (overrides: Partial<DbSpace> = {}): DbSpace =>
  ({
    createdAt: "2026-09-01T00:00:00.000Z",
    description: null,
    id: "space-id",
    name: "space",
    type: "notes",
    updatedAt: "2026-09-01T00:00:00.000Z",
    userId: "user-id",
    ...overrides,
  }) as DbSpace;

describe("spaces service getFullById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    spacesRepositoryMock.getById.mockResolvedValue({
      data: __createBaseSpace(),
    });
    BaseSettingsRepositoryMock.getBySpaceId.mockResolvedValue({
      data: {
        deleteRequiresPassword: false,
        pinned: false,
        spaceId: "space-id",
      },
    });
    NotesSettingsRepositoryMock.getBySpaceId.mockResolvedValue({
      data: {
        defaultExpanded: true,
        deleteNoteItemsWithoutConfirm: false,
        deleteNotesWithoutConfirm: false,
        progressBar: false,
        spaceId: "space-id",
      },
    });
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: [],
    });
  });

  it("returns space error as is without fetching base settings, settings and values", async () => {
    const error = {
      code: CustomError.codes.NOT_FOUND,
      message: "Space not found",
    };
    spacesRepositoryMock.getById.mockResolvedValue({
      error,
    });

    const result = await getFullById("space-id");

    expect(result).toEqual({
      error,
    });
    expect(BaseSettingsRepositoryMock.getBySpaceId).not.toHaveBeenCalled();
    expect(NotesSettingsRepositoryMock.getBySpaceId).not.toHaveBeenCalled();
    expect(notesRepositoryMock.getBySpaceId).not.toHaveBeenCalled();
  });

  it("returns base settings error as is without fetching settings and values", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    BaseSettingsRepositoryMock.getBySpaceId.mockResolvedValue({
      error,
    });

    const result = await getFullById("space-id");

    expect(result).toEqual({
      error,
    });
    expect(NotesSettingsRepositoryMock.getBySpaceId).not.toHaveBeenCalled();
    expect(notesRepositoryMock.getBySpaceId).not.toHaveBeenCalled();
  });

  it("returns settings error as is without fetching values", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    NotesSettingsRepositoryMock.getBySpaceId.mockResolvedValue({
      error,
    });

    const result = await getFullById("space-id");

    expect(result).toEqual({
      error,
    });
    expect(notesRepositoryMock.getBySpaceId).not.toHaveBeenCalled();
  });

  it("returns values error as is", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      error,
    });

    const result = await getFullById("space-id");

    expect(result).toEqual({
      error,
    });
  });

  it("returns space with its settings and values on success", async () => {
    const notes = [
      {
        afterId: null,
        createdAt: "2026-09-01T00:00:00.000Z",
        id: "note-id",
        name: "note",
        updatedAt: "2026-09-01T00:00:00.000Z",
        values: [],
        spaceId: "space-id",
      },
    ];
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: notes,
    });

    const result = await getFullById("space-id");

    expect(BaseSettingsRepositoryMock.getBySpaceId).toHaveBeenCalledWith(
      "space-id",
    );
    expect(NotesSettingsRepositoryMock.getBySpaceId).toHaveBeenCalledWith(
      "space-id",
    );
    expect(notesRepositoryMock.getBySpaceId).toHaveBeenCalledWith("space-id");
    expect(result).toEqual({
      data: {
        ...__createBaseSpace(),
        baseSettings: {
          deleteRequiresPassword: false,
          pinned: false,
        },
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: false,
          progressBar: false,
        },
        values: notes,
      },
    });
  });

  it("returns empty values when repository returns no data", async () => {
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: undefined,
    });

    const result = await getFullById("space-id");

    expect(result).toEqual({
      data: {
        ...__createBaseSpace(),
        baseSettings: {
          deleteRequiresPassword: false,
          pinned: false,
        },
        settings: {
          defaultExpanded: true,
          deleteNoteItemsWithoutConfirm: false,
          deleteNotesWithoutConfirm: false,
          progressBar: false,
        },
        values: [],
      },
    });
  });
});
