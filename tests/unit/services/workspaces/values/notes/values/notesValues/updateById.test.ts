import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteValueDataToUpdate } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import updateById from "~~/server/services/workspaces/values/notes/values/notesValues/__updateById.js";

const { notesValuesRepositoryMock } = vi.hoisted(() => ({
  notesValuesRepositoryMock: {
    updateById: vi.fn(),
  },
}));

vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesRepositoryMock,
  }),
);

describe("notesValues service updateById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates noteValueId and toUpdate to repository as is and passes data through", async () => {
    const data = {
      success: true,
    };
    notesValuesRepositoryMock.updateById.mockResolvedValue({
      data,
    });

    const toUpdate: NoteValueDataToUpdate = {
      complete: true,
      value: "new value",
    };

    const result = await updateById("note-value-id", toUpdate);

    expect(notesValuesRepositoryMock.updateById).toHaveBeenCalledWith(
      "note-value-id",
      toUpdate,
    );
    expect(notesValuesRepositoryMock.updateById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesValuesRepositoryMock.updateById.mockResolvedValue({
      error,
    });

    const result = await updateById("note-value-id", {
      value: "new value",
    });

    expect(result).toEqual({
      error,
    });
  });
});
