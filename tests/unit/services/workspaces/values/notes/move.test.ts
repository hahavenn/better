import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import move from "~~/server/services/workspaces/values/notes/__move.js";

const {
  notesRepositoryMock,
  notesValuesServiceMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  notesRepositoryMock: {
    move: vi.fn(),
  },
  notesValuesServiceMock: {
    getByNoteId: vi.fn(),
  },
  workspacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));
vi.mock(
  "~~/server/services/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesServiceMock,
  }),
);
vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

const MOVED_NOTE = {
  afterId: null,
  canBeComplete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "note-id",
  name: "Moved note",
  updatedAt: "2026-10-20T00:00:00.000Z",
  workspaceId: "target-workspace-id",
} as DbNote;

const VALUE = {
  complete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "value-id",
  noteId: "note-id",
  type: "text",
  updatedAt: "2026-01-02T00:00:00.000Z",
  value: "Preserved value",
} as DbNoteValue;

describe("notes service move", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesValuesServiceMock.getByNoteId.mockResolvedValue({
      data: [
        VALUE,
      ],
    });
    notesRepositoryMock.move.mockResolvedValue({
      data: MOVED_NOTE,
    });
  });

  it("moves the note and returns it with unchanged values", async () => {
    const result = await move(
      "note-id",
      "source-workspace-id",
      "target-workspace-id",
    );

    expect(notesValuesServiceMock.getByNoteId).toHaveBeenCalledWith("note-id");
    expect(result).toEqual({
      data: {
        ...MOVED_NOTE,
        values: [
          VALUE,
        ],
      },
    });
  });

  it("touches both workspaces with the move timestamp", async () => {
    await move("note-id", "source-workspace-id", "target-workspace-id");

    const repositoryCall = notesRepositoryMock.move.mock.calls[0];
    const updatedAt = repositoryCall?.[2];
    const cascade = repositoryCall?.[3];
    expect(updatedAt).toMatch(ISO_DATETIME_REGEX);
    expect(typeof cascade).toBe("function");

    const tx = {};
    await cascade?.(tx);

    expect(workspacesRepositoryMock.runTouchByIdTransaction.mock.calls).toEqual(
      [
        [
          tx,
          "source-workspace-id",
          updatedAt,
        ],
        [
          tx,
          "target-workspace-id",
          updatedAt,
        ],
      ],
    );
  });

  it("passes through a values error without moving", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesValuesServiceMock.getByNoteId.mockResolvedValue({
      error,
    });

    await expect(
      move("note-id", "source-workspace-id", "target-workspace-id"),
    ).resolves.toEqual({
      error,
    });
    expect(notesRepositoryMock.move).not.toHaveBeenCalled();
  });

  it("passes through a repository error", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesRepositoryMock.move.mockResolvedValue({
      error,
    });

    await expect(
      move("note-id", "source-workspace-id", "target-workspace-id"),
    ).resolves.toEqual({
      error,
    });
  });

  it("returns a fatal error when the note disappears concurrently", async () => {
    notesRepositoryMock.move.mockResolvedValue({
      data: undefined,
    });

    const result = await move(
      "note-id",
      "source-workspace-id",
      "target-workspace-id",
    );

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });
});
