/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SpaceFull } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import duplicate from "~~/server/services/spaces/__duplicate.js";

const {
  capabilitiesMock,
  createMock,
  duplicateAdapterMapMock,
  duplicateNotesAdapterMock,
  getFullByIdMock,
} = vi.hoisted(() => ({
  capabilitiesMock: {
    notes: {
      duplicate: true,
    },
  },
  createMock: vi.fn(),
  duplicateAdapterMapMock: {} as Record<string, unknown>,
  duplicateNotesAdapterMock: vi.fn(),
  getFullByIdMock: vi.fn(),
}));

vi.mock("~~/shared/constants/spaces/capabilities.js", () => ({
  SPACE_TYPE_CAPABILITIES: capabilitiesMock,
}));

vi.mock("~~/server/services/spaces/__duplicate/_.js", () => ({
  default: duplicateAdapterMapMock,
}));

vi.mock("~~/server/services/spaces/__getFullById.js", () => ({
  default: getFullByIdMock,
}));

vi.mock("~~/server/services/spaces/__create.js", () => ({
  default: createMock,
}));

const __createBaseOriginal = (overrides: Partial<SpaceFull> = {}): SpaceFull =>
  ({
    baseSettings: {
      deleteRequiresPassword: true,
      pinned: true,
    },
    createdAt: "2026-01-01T00:00:00.000Z",
    description: "original description",
    id: "space-id",
    name: "original name",
    settings: {
      defaultExpanded: false,
      deleteNoteItemsWithoutConfirm: false,
      deleteNotesWithoutConfirm: true,
      progressBar: true,
    },
    type: "notes",
    updatedAt: "2026-01-01T00:00:00.000Z",
    userId: "user-id",
    // Two notes in scrambled order: note_2 follows note_1 (afterId chain),
    // so the display order is note_1, note_2
    values: [
      {
        afterId: "note-1-id",
        canBeComplete: true,
        palette: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        id: "note-2-id",
        name: "note 2",
        updatedAt: "2026-01-01T00:00:00.000Z",
        items: [
          {
            complete: false,
            createdAt: "2026-01-01T00:00:00.000Z",
            id: "note-2-item-id",
            noteId: "note-2-id",
            file: null,
            fileId: null,
            type: "text",
            updatedAt: "2026-01-01T00:00:00.000Z",
            value: "note 2 item",
          },
        ],
        spaceId: "space-id",
      },
      {
        afterId: null,
        canBeComplete: false,
        palette: null,
        createdAt: "2026-01-01T00:00:00.000Z",
        id: "note-1-id",
        name: "note 1",
        updatedAt: "2026-01-01T00:00:00.000Z",
        items: [],
        spaceId: "space-id",
      },
    ],
    ...overrides,
  }) as SpaceFull;

describe("spaces service duplicate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capabilitiesMock.notes.duplicate = true;

    // Register the notes adapter in the mocked adapter map; its return value
    // is irrelevant for the orchestrator (it only spreads the result)
    duplicateAdapterMapMock[SPACE_TYPES.NOTES] = duplicateNotesAdapterMock;
    duplicateNotesAdapterMock.mockReturnValue({});
  });

  it("spreads the adapter's per-type part over the common part and returns the created duplicate", async () => {
    const original = __createBaseOriginal();
    const duplicateFull = __createBaseOriginal({
      baseSettings: {
        deleteRequiresPassword: true,
        pinned: false,
      },
      createdAt: "2026-09-28T12:00:00.000Z",
      id: "duplicate-id",
      updatedAt: "2026-09-28T12:00:00.000Z",
    });
    // Per-type part as built by the type's adapter
    const perTypeData = {
      settings: original.settings,
      type: SPACE_TYPES.NOTES,
      values: [
        {
          afterId: null,
          canBeComplete: false,
          palette: null,
          createdAt: null,
          id: null,
          name: "note 1",
          updatedAt: null,
          items: [],
          spaceId: null,
        },
      ],
    };
    duplicateNotesAdapterMock.mockReturnValue(perTypeData);

    getFullByIdMock
      .mockResolvedValueOnce({
        data: original,
      })
      .mockResolvedValueOnce({
        data: duplicateFull,
      });
    createMock.mockResolvedValue({
      failed: [],
      success: [
        {
          id: "duplicate-id",
          tempId: undefined,
        },
      ],
    });

    const result = await duplicate("space-id");

    expect(getFullByIdMock).toHaveBeenCalledWith("space-id");

    // The per-type part comes from the type's adapter and is spread over the
    // common part; the copy is never pinned and gets fresh identity
    expect(duplicateNotesAdapterMock).toHaveBeenCalledWith(original);
    expect(createMock).toHaveBeenCalledWith([
      {
        ...perTypeData,
        baseSettings: {
          deleteRequiresPassword: true,
          pinned: false,
        },
        createdAt: null,
        description: original.description,
        id: null,
        name: original.name,
        updatedAt: null,
        userId: original.userId,
      },
    ]);

    // The full duplicate is fetched by the created id
    expect(getFullByIdMock).toHaveBeenCalledWith("duplicate-id");
    expect(result).toEqual({
      data: duplicateFull,
    });
  });

  it("returns the getFullById error when reading the original fails", async () => {
    const error = {
      code: CustomError.codes.NOT_FOUND,
      message: "Space not found",
    };
    getFullByIdMock.mockResolvedValue({
      error,
    });

    const result = await duplicate("space-id");

    expect(result).toEqual({
      error,
    });
    expect(duplicateNotesAdapterMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("rejects an unsupported type before calling even a stale registered adapter", async () => {
    capabilitiesMock.notes.duplicate = false;
    getFullByIdMock.mockResolvedValue({
      data: __createBaseOriginal(),
    });

    expect(await duplicate("space-id")).toEqual({
      error: {
        code: CustomError.codes.UNSUPPORTED,
        message: "Space type does not support duplication",
      },
    });
    expect(duplicateNotesAdapterMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
    expect(getFullByIdMock).toHaveBeenCalledTimes(1);
  });

  it("returns a fatal error when the space type has no registered duplicate adapter", async () => {
    delete duplicateAdapterMapMock[SPACE_TYPES.NOTES];
    getFullByIdMock.mockResolvedValue({
      data: __createBaseOriginal(),
    });

    const result = await duplicate("space-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(duplicateNotesAdapterMock).not.toHaveBeenCalled();
    expect(createMock).not.toHaveBeenCalled();
  });

  it("returns a fatal error when the creation fails", async () => {
    getFullByIdMock.mockResolvedValue({
      data: __createBaseOriginal(),
    });
    createMock.mockResolvedValue({
      failed: [
        {
          reason: "Fatal",
          tempId: undefined,
        },
      ],
      success: [],
    });

    const result = await duplicate("space-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    // The duplicate was not created — no second full fetch
    expect(getFullByIdMock).toHaveBeenCalledTimes(1);
  });

  it("returns the getFullById error when reading the created duplicate fails", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    getFullByIdMock
      .mockResolvedValueOnce({
        data: __createBaseOriginal(),
      })
      .mockResolvedValueOnce({
        error,
      });
    createMock.mockResolvedValue({
      failed: [],
      success: [
        {
          id: "duplicate-id",
          tempId: undefined,
        },
      ],
    });

    const result = await duplicate("space-id");

    expect(result).toEqual({
      error,
    });
  });
});
