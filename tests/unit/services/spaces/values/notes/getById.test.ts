/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import getById from "~~/server/services/spaces/values/notes/__getById.js";

const { notesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

const __createBaseNote = (overrides: Partial<DbNote> = {}): DbNote =>
  ({
    afterId: null,
    canBeComplete: true,
    id: "note-id",
    name: "note",
    spaceId: "space-id",
    ...overrides,
  }) as DbNote;

describe("notes service getById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository without toReturn and passes data through", async () => {
    const note = __createBaseNote();
    notesRepositoryMock.getById.mockResolvedValue({
      data: note,
    });

    const result = await getById("note-id");

    expect(notesRepositoryMock.getById).toHaveBeenCalledWith("note-id");
    expect(notesRepositoryMock.getById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: note,
    });
  });

  it("delegates toReturn to repository when provided", async () => {
    const partial = {
      id: "note-id",
    };
    notesRepositoryMock.getById.mockResolvedValue({
      data: partial,
    });

    const result = await getById("note-id", [
      "id",
      "name",
    ]);

    expect(notesRepositoryMock.getById).toHaveBeenCalledWith("note-id", [
      "id",
      "name",
    ]);
    expect(result).toEqual({
      data: partial,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.NOT_FOUND,
      message: "Note not found",
    };
    notesRepositoryMock.getById.mockResolvedValue({
      error,
    });

    const result = await getById("note-id");

    expect(result).toEqual({
      error,
    });
  });
});
