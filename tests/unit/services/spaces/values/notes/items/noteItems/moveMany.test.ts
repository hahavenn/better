/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import moveMany from "~~/server/services/spaces/values/notes/items/noteItems/__moveMany.js";

const {
  createNoteMock,
  getNotesBySpaceIdMock,
  getNoteByIdMock,
  moveManyMock,
  runMoveManyMock,
  setAfterIdMock,
  touchNoteMock,
  touchSpaceMock,
} = vi.hoisted(() => ({
  createNoteMock: vi.fn(),
  getNotesBySpaceIdMock: vi.fn(),
  getNoteByIdMock: vi.fn(),
  moveManyMock: vi.fn(),
  runMoveManyMock: vi.fn(),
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
      moveMany: moveManyMock,
      runMoveManyTransaction: runMoveManyMock,
    },
  }),
);

const MOVED = [
  {
    id: "item-id",
    noteId: "target-note-id",
  },
] as never[];

describe("noteItems service moveMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-02-01T00:00:00.000Z"));
  });

  it("moves to an existing note and touches both hierarchies", async () => {
    getNoteByIdMock.mockResolvedValue({
      data: {
        canBeComplete: false,
      },
    });
    moveManyMock.mockImplementation(async (...args) => {
      await args[5]("tx");
      return {
        data: MOVED,
      };
    });

    const result = await moveMany(
      "source-space-id",
      "source-note-id",
      [
        "item-id",
      ],
      "target-space-id",
      "target-note-id",
    );

    expect(moveManyMock).toHaveBeenCalledWith(
      "source-note-id",
      [
        "item-id",
      ],
      "target-note-id",
      true,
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
    expect(result).toEqual({
      data: MOVED,
    });
    vi.useRealTimers();
  });

  it("creates an untitled target note inside the same transaction", async () => {
    getNotesBySpaceIdMock.mockResolvedValue({
      data: [],
    });
    runMoveManyMock.mockResolvedValue([
      {
        ...MOVED[0],
        noteId: "created-note-id",
      },
    ]);
    createNoteMock.mockImplementation(async (_notes, cascade) => {
      await cascade("tx");
      return {
        data: {
          success: true,
        },
      };
    });

    const result = await moveMany(
      "source-space-id",
      "source-note-id",
      [
        "item-id",
      ],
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
    expect(runMoveManyMock).toHaveBeenCalledWith(
      "tx",
      "source-note-id",
      [
        "item-id",
      ],
      "created-note-id",
      true,
      "2026-02-01T00:00:00.000Z",
    );
    expect(result.data?.[0]?.noteId).toBe("created-note-id");
    vi.useRealTimers();
  });
});
