import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteDataToUpdate } from "~~/shared/types/workspaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/workspaces/values/notes/__updateById.js";

const { notesRepositoryMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    updateById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

describe("notes service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates noteId and toUpdate to repository as is and passes data through", async () => {
    const data = {
      success: true,
    };
    notesRepositoryMock.updateById.mockResolvedValue({
      data,
    });

    const toUpdate: NoteDataToUpdate = {
      afterId: "after-id",
      name: "new name",
    };

    const result = await updateById("note-id", toUpdate);

    expect(notesRepositoryMock.updateById).toHaveBeenCalledWith(
      "note-id",
      toUpdate,
    );
    expect(notesRepositoryMock.updateById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesRepositoryMock.updateById.mockResolvedValue({
      error,
    });

    const result = await updateById("note-id", {
      name: "new name",
    });

    expect(result).toEqual({
      error,
    });
  });
});
