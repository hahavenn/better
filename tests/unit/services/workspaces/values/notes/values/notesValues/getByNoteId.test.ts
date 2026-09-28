import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getByNoteId from "~~/server/services/workspaces/values/notes/values/notesValues/__getByNoteId.js";

const { notesValuesRepositoryMock } = vi.hoisted(() => ({
  notesValuesRepositoryMock: {
    getByNoteId: vi.fn(),
  },
}));

vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesRepositoryMock,
  }),
);

const __createBaseNoteValue = (
  overrides: Partial<DbNoteValue> = {},
): DbNoteValue =>
  ({
    complete: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-value-id",
    noteId: "note-id",
    type: "text",
    updatedAt: "2026-09-01T00:00:00.000Z",
    value: "value",
    ...overrides,
  }) as DbNoteValue;

describe("notesValues service getByNoteId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository and passes data through", async () => {
    const notesValues = [
      __createBaseNoteValue(),
      __createBaseNoteValue({
        id: "another-note-value-id",
      }),
    ];
    notesValuesRepositoryMock.getByNoteId.mockResolvedValue({
      data: notesValues,
    });

    const result = await getByNoteId("note-id");

    expect(notesValuesRepositoryMock.getByNoteId).toHaveBeenCalledWith(
      "note-id",
    );
    expect(notesValuesRepositoryMock.getByNoteId).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: notesValues,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesValuesRepositoryMock.getByNoteId.mockResolvedValue({
      error,
    });

    const result = await getByNoteId("note-id");

    expect(result).toEqual({
      error,
    });
  });
});
