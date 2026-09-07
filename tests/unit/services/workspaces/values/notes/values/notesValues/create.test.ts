import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteValueDataToCreate } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/workspaces/values/notes/values/notesValues/__create.js";

const { notesValuesRepositoryMock } = vi.hoisted(() => ({
  notesValuesRepositoryMock: {
    create: vi.fn(),
  },
}));

vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesRepositoryMock,
  }),
);

const __createBaseNoteValue = (
  overrides: Partial<NoteValueDataToCreate> = {},
): NoteValueDataToCreate =>
  ({
    canBeComplete: true,
    complete: false,
    id: null,
    noteId: "note-id",
    tempId: "temp-value",
    type: "text",
    value: "value",
    ...overrides,
  }) as NoteValueDataToCreate;

describe("notesValues service create", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns created ids mapped to tempIds on success", async () => {
    notesValuesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await create([
      __createBaseNoteValue({
        tempId: "temp-1",
      }),
      __createBaseNoteValue({
        tempId: "temp-2",
      }),
      __createBaseNoteValue({
        tempId: undefined,
      }),
    ]);

    const created = notesValuesRepositoryMock.create.mock.calls[0]?.[0];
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
        {
          id: created?.[2]?.id,
          tempId: undefined,
        },
      ],
    });
  });

  it("returns repository error as is and does not build success result", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesValuesRepositoryMock.create.mockResolvedValue({
      error,
    });

    const result = await create([
      __createBaseNoteValue(),
    ]);

    expect(result).toEqual({
      error,
    });
  });
});
