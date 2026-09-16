import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getById from "~~/server/services/workspaces/values/notes/values/notesValues/__getById.js";

const { notesValuesRepositoryMock } = vi.hoisted(() => ({
  notesValuesRepositoryMock: {
    getById: vi.fn(),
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
    canBeComplete: true,
    complete: false,
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "note-value-id",
    noteId: "note-id",
    type: "text",
    updatedAt: "2026-09-01T00:00:00.000Z",
    value: "value",
    ...overrides,
  }) as DbNoteValue;

describe("notesValues service getById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository without toReturn and passes data through", async () => {
    const noteValue = __createBaseNoteValue();
    notesValuesRepositoryMock.getById.mockResolvedValue({
      data: noteValue,
    });

    const result = await getById("note-value-id");

    expect(notesValuesRepositoryMock.getById).toHaveBeenCalledWith(
      "note-value-id",
    );
    expect(notesValuesRepositoryMock.getById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: noteValue,
    });
  });

  it("delegates toReturn to repository when provided", async () => {
    const partial = {
      id: "note-value-id",
    };
    notesValuesRepositoryMock.getById.mockResolvedValue({
      data: partial,
    });

    const result = await getById("note-value-id", [
      "id",
      "value",
    ]);

    expect(notesValuesRepositoryMock.getById).toHaveBeenCalledWith(
      "note-value-id",
      [
        "id",
        "value",
      ],
    );
    expect(result).toEqual({
      data: partial,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.NOT_FOUND,
      message: "Note value not found",
    };
    notesValuesRepositoryMock.getById.mockResolvedValue({
      error,
    });

    const result = await getById("note-value-id");

    expect(result).toEqual({
      error,
    });
  });
});
