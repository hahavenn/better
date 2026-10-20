import { beforeEach, describe, expect, it, vi } from "vitest";

import move from "~~/server/services/workspaces/values/notes/values/notesValues/__move.js";

const {
  createNoteMock,
  getNotesByWorkspaceIdMock,
  getNoteByIdMock,
  getValueByIdMock,
  moveValueMock,
  runMoveMock,
  setAfterIdMock,
  touchNoteMock,
  touchWorkspaceMock,
} = vi.hoisted(() => ({
  createNoteMock: vi.fn(),
  getNotesByWorkspaceIdMock: vi.fn(),
  getNoteByIdMock: vi.fn(),
  getValueByIdMock: vi.fn(),
  moveValueMock: vi.fn(),
  runMoveMock: vi.fn(),
  setAfterIdMock: vi.fn(),
  touchNoteMock: vi.fn(),
  touchWorkspaceMock: vi.fn(),
}));

vi.mock("uuid", () => ({
  v4: () => "created-note-id",
}));
vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: {
    runTouchByIdTransaction: touchWorkspaceMock,
  },
}));
vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: {
    create: createNoteMock,
    getById: getNoteByIdMock,
    getByWorkspaceId: getNotesByWorkspaceIdMock,
    runSetAfterIdByIdTransaction: setAfterIdMock,
    runTouchByIdsTransaction: touchNoteMock,
  },
}));
vi.mock(
  "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: {
      move: moveValueMock,
      runMoveTransaction: runMoveMock,
    },
  }),
);
vi.mock(
  "~~/server/services/workspaces/values/notes/values/notesValues/__getById.js",
  () => ({
    default: getValueByIdMock,
  }),
);

const SOURCE = {
  complete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "value-id",
  noteId: "source-note-id",
  type: "text",
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "Value",
};

describe("notesValues service move", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-02-01T00:00:00.000Z"));
    getValueByIdMock.mockResolvedValue({
      data: SOURCE,
    });
  });

  it("moves to an existing note and touches both hierarchies", async () => {
    getNoteByIdMock.mockResolvedValue({
      data: {
        canBeComplete: false,
      },
    });
    moveValueMock.mockImplementation(async (...args) => {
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
      "value-id",
      "source-workspace-id",
      "target-workspace-id",
      "target-note-id",
    );

    expect(moveValueMock).toHaveBeenCalledWith(
      "value-id",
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
    expect(touchWorkspaceMock).toHaveBeenCalledTimes(2);
    expect(result.data?.noteId).toBe("target-note-id");
    vi.useRealTimers();
  });

  it("creates an untitled non-completable note inside the move transaction", async () => {
    getNotesByWorkspaceIdMock.mockResolvedValue({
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
      "value-id",
      "source-workspace-id",
      "target-workspace-id",
      null,
    );

    expect(createNoteMock.mock.calls[0]?.[0]).toEqual([
      expect.objectContaining({
        canBeComplete: false,
        id: "created-note-id",
        name: null,
        workspaceId: "target-workspace-id",
      }),
    ]);
    expect(runMoveMock).toHaveBeenCalledWith(
      "tx",
      "value-id",
      "created-note-id",
      false,
      "2026-02-01T00:00:00.000Z",
    );
    expect(result.data?.noteId).toBe("created-note-id");
    vi.useRealTimers();
  });
});
