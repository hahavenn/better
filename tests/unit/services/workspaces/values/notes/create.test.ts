import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteDataToCreate } from "~~/shared/types/workspaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/workspaces/values/notes/__create.js";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const { notesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    create: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

const __createBaseNote = (
  overrides: Partial<NoteDataToCreate> = {},
): NoteDataToCreate =>
  ({
    afterId: null,
    id: null,
    name: "note",
    tempId: "temp-note",
    values: [
      {
        canBeComplete: true,
        complete: false,
        id: null,
        noteId: null,
        tempId: "temp-value",
        type: "text",
        value: "value",
      },
    ],
    workspaceId: "workspace-id",
    ...overrides,
  }) as NoteDataToCreate;

describe("notes service create", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates prepared notes and returns ids mapped to tempIds on success", async () => {
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await create([
      __createBaseNote({
        tempId: "temp-1",
      }),
      __createBaseNote({
        tempId: "temp-2",
      }),
    ]);

    const created = notesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created).toHaveLength(2);

    for (const note of created ?? []) {
      expect(note.id).toMatch(UUID_V4_REGEX);
      expect("tempId" in note).toBe(false);

      // Values are prepared by NotesValuesService: generated ids and
      // noteId pointing to the created note
      expect(note.values).toHaveLength(1);
      expect(note.values[0]?.id).toMatch(UUID_V4_REGEX);
      expect(note.values[0]?.noteId).toBe(note.id);
      expect("tempId" in (note.values[0] ?? {})).toBe(false);
    }

    expect(result).toEqual({
      success: [
        {
          id: created?.[0]?.id,
          tempId: "temp-1",
        },
        {
          id: created?.[1]?.id,
          tempId: "temp-2",
        },
      ],
    });
  });

  it("returns repository error as is", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesRepositoryMock.create.mockResolvedValue({
      error,
    });

    const result = await create([
      __createBaseNote(),
    ]);

    expect(result).toEqual({
      error,
    });
  });
});
