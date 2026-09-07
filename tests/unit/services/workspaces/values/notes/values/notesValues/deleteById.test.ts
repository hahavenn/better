import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/workspaces/values/notes/values/notesValues/__deleteById.js";

const { notesValuesRepositoryMock } = vi.hoisted(() => ({
  notesValuesRepositoryMock: {
    deleteById: vi.fn(),
  },
}));

vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesRepositoryMock,
  }),
);

describe("notesValues service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates to repository and passes data through", async () => {
    const data = {
      success: true,
    };
    notesValuesRepositoryMock.deleteById.mockResolvedValue({
      data,
    });

    const result = await deleteById("note-value-id");

    expect(notesValuesRepositoryMock.deleteById).toHaveBeenCalledWith(
      "note-value-id",
    );
    expect(notesValuesRepositoryMock.deleteById).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data,
    });
  });

  it("passes repository error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesValuesRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("note-value-id");

    expect(result).toEqual({
      error,
    });
  });
});
