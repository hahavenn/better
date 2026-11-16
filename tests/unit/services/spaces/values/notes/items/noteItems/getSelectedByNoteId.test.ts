/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import getSelectedByNoteId from "~~/server/services/spaces/values/notes/items/noteItems/__getSelectedByNoteId.js";

const { getByNoteIdMock } = vi.hoisted(() => ({
  getByNoteIdMock: vi.fn(),
}));

vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: {
      getByNoteId: getByNoteIdMock,
    },
  }),
);

const ITEMS = [
  {
    id: "first-id",
  },
  {
    id: "second-id",
  },
  {
    id: "third-id",
  },
] as never[];

describe("noteItems service getSelectedByNoteId", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getByNoteIdMock.mockResolvedValue({
      data: ITEMS,
    });
  });

  it("returns a strict subset in repository display order", async () => {
    const result = await getSelectedByNoteId("note-id", [
      "third-id",
      "first-id",
    ]);

    expect(getByNoteIdMock).toHaveBeenCalledWith("note-id");
    expect(result).toEqual({
      data: [
        ITEMS[0],
        ITEMS[2],
      ],
    });
  });

  it("returns not found when one requested item is outside the note", async () => {
    await expect(
      getSelectedByNoteId("note-id", [
        "first-id",
        "missing-id",
      ]),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Note item not found",
      },
    });
  });

  it("passes repository errors through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    getByNoteIdMock.mockResolvedValue({
      error,
    });

    await expect(
      getSelectedByNoteId("note-id", [
        "first-id",
      ]),
    ).resolves.toEqual({
      error,
    });
  });
});
