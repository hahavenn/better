import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import copyMany from "~~/server/services/workspaces/values/notes/__copyMany.js";

const { notesRepositoryMock, prepareToCreateMock, workspacesRepositoryMock } =
  vi.hoisted(() => ({
    notesRepositoryMock: {
      create: vi.fn(),
      getByWorkspaceId: vi.fn(),
      runSetAfterIdByIdTransaction: vi.fn(),
    },
    prepareToCreateMock: vi.fn(),
    workspacesRepositoryMock: {
      runTouchByIdTransaction: vi.fn(),
    },
  }));

vi.mock(
  "~~/server/services/workspaces/values/notes/__prepareToCreate.js",
  () => ({
    default: prepareToCreateMock,
  }),
);
vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));
vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

const __createNote = (
  overrides: Partial<DbNoteWithValues> = {},
): DbNoteWithValues =>
  ({
    afterId: null,
    canBeComplete: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    id: "first-note-id",
    name: "First note",
    updatedAt: "2026-01-01T00:00:00.000Z",
    values: [],
    workspaceId: "source-workspace-id",
    ...overrides,
  }) as DbNoteWithValues;

const __createCopy = (
  overrides: Partial<DbNoteWithValues> = {},
): DbNoteWithValues =>
  __createNote({
    createdAt: "2026-10-22T10:00:00.000Z",
    id: "first-copy-id",
    updatedAt: "2026-10-22T10:00:00.000Z",
    workspaceId: "target-workspace-id",
    ...overrides,
  });

describe("notes service copyMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesRepositoryMock.runSetAfterIdByIdTransaction.mockResolvedValue(
      undefined,
    );
    workspacesRepositoryMock.runTouchByIdTransaction.mockResolvedValue(
      undefined,
    );
  });

  it("copies selected notes as a source-ordered block at the target head", async () => {
    const first = __createNote({
      values: [
        {
          complete: true,
          createdAt: "2026-01-01T00:00:00.000Z",
          id: "value-id",
          noteId: "first-note-id",
          type: "text",
          updatedAt: "2026-01-01T00:00:00.000Z",
          value: "value",
        },
      ],
    });
    const second = __createNote({
      afterId: first.id,
      id: "second-note-id",
      name: "Second note",
    });
    const third = __createNote({
      afterId: second.id,
      id: "third-note-id",
      name: "Third note",
    });
    const previousFirst = __createNote({
      id: "target-first-id",
      name: "Target first",
      workspaceId: "target-workspace-id",
    });
    const firstCopy = __createCopy();
    const thirdCopy = __createCopy({
      id: "third-copy-id",
      name: "Third note",
      updatedAt: "2026-10-22T10:00:00.001Z",
    });

    notesRepositoryMock.getByWorkspaceId
      .mockResolvedValueOnce({
        data: [
          third,
          first,
          second,
        ],
      })
      .mockResolvedValueOnce({
        data: [
          previousFirst,
        ],
      });
    prepareToCreateMock.mockResolvedValue([
      firstCopy,
      thirdCopy,
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await copyMany(
      "source-workspace-id",
      [
        third.id,
        first.id,
      ],
      "target-workspace-id",
    );

    expect(prepareToCreateMock).toHaveBeenCalledWith([
      {
        afterId: null,
        canBeComplete: true,
        createdAt: null,
        name: "First note",
        updatedAt: null,
        values: [
          {
            complete: true,
            createdAt: null,
            type: "text",
            updatedAt: null,
            value: "value",
          },
        ],
        workspaceId: "target-workspace-id",
      },
      {
        afterId: null,
        canBeComplete: true,
        createdAt: null,
        name: "Third note",
        updatedAt: null,
        values: [],
        workspaceId: "target-workspace-id",
      },
    ]);
    expect(firstCopy.afterId).toBeNull();
    expect(thirdCopy.afterId).toBe(firstCopy.id);
    expect(result).toEqual({
      data: [
        firstCopy,
        thirdCopy,
      ],
    });

    const transactionCallback = notesRepositoryMock.create.mock.calls[0]?.[1];
    const tx = {};
    await transactionCallback?.(tx);

    expect(
      notesRepositoryMock.runSetAfterIdByIdTransaction,
    ).toHaveBeenCalledWith(
      tx,
      previousFirst.id,
      thirdCopy.id,
      thirdCopy.updatedAt,
    );
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "target-workspace-id", thirdCopy.updatedAt);
  });

  it("copies every source note when ids are null", async () => {
    const source = __createNote();
    const copy = __createCopy();
    notesRepositoryMock.getByWorkspaceId
      .mockResolvedValueOnce({
        data: [
          source,
        ],
      })
      .mockResolvedValueOnce({
        data: [],
      });
    prepareToCreateMock.mockResolvedValue([
      copy,
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await expect(
      copyMany("source-workspace-id", null, "target-workspace-id"),
    ).resolves.toEqual({
      data: [
        copy,
      ],
    });
  });

  it("does not read or touch the target when copy-all has no sources", async () => {
    notesRepositoryMock.getByWorkspaceId.mockResolvedValueOnce({
      data: [],
    });

    await expect(
      copyMany("source-workspace-id", null, "target-workspace-id"),
    ).resolves.toEqual({
      data: [],
    });
    expect(notesRepositoryMock.getByWorkspaceId).toHaveBeenCalledOnce();
    expect(prepareToCreateMock).not.toHaveBeenCalled();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("returns not found before writing when a selected id is outside the source", async () => {
    notesRepositoryMock.getByWorkspaceId.mockResolvedValueOnce({
      data: [
        __createNote(),
      ],
    });

    await expect(
      copyMany(
        "source-workspace-id",
        [
          "first-note-id",
          "missing-note-id",
        ],
        "target-workspace-id",
      ),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      },
    });
    expect(notesRepositoryMock.getByWorkspaceId).toHaveBeenCalledOnce();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it.each([
    [
      "source read",
      1,
    ],
    [
      "target read",
      2,
    ],
  ])("passes through a %s error", async (_name, failingCall) => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [
        __createNote(),
      ],
    });
    notesRepositoryMock.getByWorkspaceId.mockResolvedValueOnce(
      failingCall === 1
        ? {
            error,
          }
        : {
            data: [
              __createNote(),
            ],
          },
    );
    if (failingCall === 2) {
      notesRepositoryMock.getByWorkspaceId.mockResolvedValueOnce({
        error,
      });
    }

    await expect(
      copyMany(
        "source-workspace-id",
        [
          "first-note-id",
        ],
        "target-workspace-id",
      ),
    ).resolves.toEqual({
      error,
    });
  });

  it("passes through a create error", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesRepositoryMock.getByWorkspaceId
      .mockResolvedValueOnce({
        data: [
          __createNote(),
        ],
      })
      .mockResolvedValueOnce({
        data: [],
      });
    prepareToCreateMock.mockResolvedValue([
      __createCopy(),
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      error,
    });

    await expect(
      copyMany(
        "source-workspace-id",
        [
          "first-note-id",
        ],
        "target-workspace-id",
      ),
    ).resolves.toEqual({
      error,
    });
  });

  it("returns fatal when preparation loses a copy", async () => {
    notesRepositoryMock.getByWorkspaceId
      .mockResolvedValueOnce({
        data: [
          __createNote(),
        ],
      })
      .mockResolvedValueOnce({
        data: [],
      });
    prepareToCreateMock.mockResolvedValue([]);

    await expect(
      copyMany(
        "source-workspace-id",
        [
          "first-note-id",
        ],
        "target-workspace-id",
      ),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });
});
