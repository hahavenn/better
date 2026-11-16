/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteMany from "~~/server/services/spaces/values/notes/items/noteItems/__deleteMany.js";

const { deleteManyMock, touchNoteMock, touchSpaceMock } = vi.hoisted(() => ({
  deleteManyMock: vi.fn(),
  touchNoteMock: vi.fn(),
  touchSpaceMock: vi.fn(),
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: {
    runTouchByIdTransaction: touchSpaceMock,
  },
}));
vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: {
    runTouchByIdsTransaction: touchNoteMock,
  },
}));
vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: {
      deleteMany: deleteManyMock,
    },
  }),
);

describe("noteItems service deleteMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-02-01T00:00:00.000Z"));
  });

  it("delegates strict deletion and touches the parent hierarchy", async () => {
    const data = {
      success: true,
    };
    deleteManyMock.mockImplementation(async (_noteId, _ids, cascade) => {
      await cascade("tx");
      return {
        data,
      };
    });

    const result = await deleteMany("space-id", "note-id", [
      "item-id",
    ]);

    expect(deleteManyMock).toHaveBeenCalledWith(
      "note-id",
      [
        "item-id",
      ],
      expect.any(Function),
    );
    expect(touchNoteMock).toHaveBeenCalledWith(
      "tx",
      [
        "note-id",
      ],
      "2026-02-01T00:00:00.000Z",
    );
    expect(touchSpaceMock).toHaveBeenCalledWith(
      "tx",
      "space-id",
      "2026-02-01T00:00:00.000Z",
    );
    expect(result).toEqual({
      data,
    });
    vi.useRealTimers();
  });

  it("passes repository errors through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    deleteManyMock.mockResolvedValue({
      error,
    });

    await expect(
      deleteMany("space-id", "note-id", [
        "item-id",
      ]),
    ).resolves.toEqual({
      error,
    });
    vi.useRealTimers();
  });
});
