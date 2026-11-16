/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import move from "~~/server/services/spaces/values/notes/items/noteItems/__move.js";

const {
  createNoteMock,
  getNotesBySpaceIdMock,
  getNoteByIdMock,
  getItemByIdMock,
  moveItemMock,
  runMoveMock,
  setAfterIdMock,
  touchNoteMock,
  touchSpaceMock,
} = vi.hoisted(() => ({
  createNoteMock: vi.fn(),
  getNotesBySpaceIdMock: vi.fn(),
  getNoteByIdMock: vi.fn(),
  getItemByIdMock: vi.fn(),
  moveItemMock: vi.fn(),
  runMoveMock: vi.fn(),
  setAfterIdMock: vi.fn(),
  touchNoteMock: vi.fn(),
  touchSpaceMock: vi.fn(),
}));

vi.mock("uuid", () => ({
  v4: () => "created-note-id",
}));
vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: {
    runTouchByIdTransaction: touchSpaceMock,
  },
}));
vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: {
    create: createNoteMock,
    getById: getNoteByIdMock,
    getBySpaceId: getNotesBySpaceIdMock,
    runSetAfterIdByIdTransaction: setAfterIdMock,
    runTouchByIdsTransaction: touchNoteMock,
  },
}));
vi.mock(
  "~~/server/repositories/spaces/values/notes/items/noteItems/index.js",
  () => ({
    default: {
      move: moveItemMock,
      runMoveTransaction: runMoveMock,
    },
  }),
);
vi.mock(
  "~~/server/services/spaces/values/notes/items/noteItems/__getById.js",
  () => ({
    default: getItemByIdMock,
  }),
);

const SOURCE = {
  complete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "item-id",
  noteId: "source-note-id",
  file: null,
  fileId: null,
  type: "text",
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "Value",
};

describe("noteItems service move", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-02-01T00:00:00.000Z"));
    getItemByIdMock.mockResolvedValue({
      data: SOURCE,
    });
  });

  it("moves to an existing note and touches both hierarchies", async () => {
    getNoteByIdMock.mockResolvedValue({
      data: {
        canBeComplete: false,
      },
    });
    moveItemMock.mockImplementation(async (...args) => {
      await args[4]("tx");
      return {
        data: {
          ...SOURCE,
          complete: false,
          noteId: "target-note-id",
          updatedAt: "2026-02-01T00:00:00.000Z",
        },
      };
    });

    const result = await move(
      "item-id",
      "source-space-id",
      "target-space-id",
      "target-note-id",
    );

    expect(moveItemMock).toHaveBeenCalledWith(
      "item-id",
      "target-note-id",
      false,
      "2026-02-01T00:00:00.000Z",
      expect.any(Function),
    );
    expect(touchNoteMock).toHaveBeenCalledWith(
      "tx",
      [
        "source-note-id",
        "target-note-id",
      ],
      "2026-02-01T00:00:00.000Z",
    );
    expect(touchSpaceMock).toHaveBeenCalledTimes(2);
    expect(result.data?.noteId).toBe("target-note-id");
    vi.useRealTimers();
  });

  it("creates an untitled non-completable note inside the move transaction", async () => {
    getNotesBySpaceIdMock.mockResolvedValue({
      data: [],
    });
    runMoveMock.mockResolvedValue({
      ...SOURCE,
      complete: false,
      noteId: "created-note-id",
      updatedAt: "2026-02-01T00:00:00.000Z",
    });
    createNoteMock.mockImplementation(async (_notes, callback) => {
      await callback("tx");
      return {
        data: {
          success: true,
        },
      };
    });

    const result = await move(
      "item-id",
      "source-space-id",
      "target-space-id",
      null,
    );

    expect(createNoteMock.mock.calls[0]?.[0]).toEqual([
      expect.objectContaining({
        canBeComplete: false,
        id: "created-note-id",
        name: null,
        spaceId: "target-space-id",
      }),
    ]);
    expect(runMoveMock).toHaveBeenCalledWith(
      "tx",
      "item-id",
      "created-note-id",
      false,
      "2026-02-01T00:00:00.000Z",
    );
    expect(result.data?.noteId).toBe("created-note-id");
    vi.useRealTimers();
  });
});
