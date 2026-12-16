/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import copyMany from "~~/server/services/spaces/values/notes/__copyMany.js";

const { notesRepositoryMock, prepareToCreateMock, spacesRepositoryMock } =
  vi.hoisted(() => ({
    notesRepositoryMock: {
      create: vi.fn(),
      getBySpaceId: vi.fn(),
      runSetAfterIdByIdTransaction: vi.fn(),
    },
    prepareToCreateMock: vi.fn(),
    spacesRepositoryMock: {
      runTouchByIdTransaction: vi.fn(),
    },
  }));

vi.mock("~~/server/services/spaces/values/notes/__prepareToCreate.js", () => ({
  default: prepareToCreateMock,
}));
vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));
vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

const __createNote = (
  overrides: Partial<NoteBaseWithItems> = {},
): NoteBaseWithItems =>
  ({
    afterId: null,
    canBeComplete: true,
    palette: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    id: "first-note-id",
    name: "First note",
    updatedAt: "2026-01-01T00:00:00.000Z",
    items: [],
    spaceId: "source-space-id",
    ...overrides,
  }) as NoteBaseWithItems;

const __createCopy = (
  overrides: Partial<NoteBaseWithItems> = {},
): NoteBaseWithItems =>
  __createNote({
    createdAt: "2026-10-22T10:00:00.000Z",
    id: "first-copy-id",
    updatedAt: "2026-10-22T10:00:00.000Z",
    spaceId: "target-space-id",
    ...overrides,
  });

describe("notes service copyMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesRepositoryMock.runSetAfterIdByIdTransaction.mockResolvedValue(
      undefined,
    );
    spacesRepositoryMock.runTouchByIdTransaction.mockResolvedValue(undefined);
  });

  it("copies selected notes as a source-ordered block at the target head", async () => {
    const first = __createNote({
      items: [
        {
          complete: true,
          createdAt: "2026-01-01T00:00:00.000Z",
          id: "value-id",
          noteId: "first-note-id",
          file: null,
          fileId: null,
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
      spaceId: "target-space-id",
    });
    const firstCopy = __createCopy();
    const thirdCopy = __createCopy({
      id: "third-copy-id",
      name: "Third note",
      updatedAt: "2026-10-22T10:00:00.001Z",
    });

    notesRepositoryMock.getBySpaceId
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
      data: [
        firstCopy,
        thirdCopy,
      ],
    });

    const result = await copyMany(
      "source-space-id",
      [
        third.id,
        first.id,
      ],
      "target-space-id",
    );

    expect(prepareToCreateMock).toHaveBeenCalledWith([
      {
        afterId: null,
        canBeComplete: true,
        palette: null,
        createdAt: null,
        name: "First note",
        updatedAt: null,
        items: [
          {
            complete: true,
            createdAt: null,
            file: null,
            fileId: null,
            type: "text",
            updatedAt: null,
            value: "value",
          },
        ],
        spaceId: "target-space-id",
      },
      {
        afterId: null,
        canBeComplete: true,
        palette: null,
        createdAt: null,
        name: "Third note",
        updatedAt: null,
        items: [],
        spaceId: "target-space-id",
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
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "target-space-id",
      thirdCopy.updatedAt,
    );
  });

  it("copies every source note when ids are null", async () => {
    const source = __createNote();
    const copy = __createCopy();
    notesRepositoryMock.getBySpaceId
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
      data: [
        copy,
      ],
    });

    await expect(
      copyMany("source-space-id", null, "target-space-id"),
    ).resolves.toEqual({
      data: [
        copy,
      ],
    });
  });

  it("does not read or touch the target when copy-all has no sources", async () => {
    notesRepositoryMock.getBySpaceId.mockResolvedValueOnce({
      data: [],
    });

    await expect(
      copyMany("source-space-id", null, "target-space-id"),
    ).resolves.toEqual({
      data: [],
    });
    expect(notesRepositoryMock.getBySpaceId).toHaveBeenCalledOnce();
    expect(prepareToCreateMock).not.toHaveBeenCalled();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("returns not found before writing when a selected id is outside the source", async () => {
    notesRepositoryMock.getBySpaceId.mockResolvedValueOnce({
      data: [
        __createNote(),
      ],
    });

    await expect(
      copyMany(
        "source-space-id",
        [
          "first-note-id",
          "missing-note-id",
        ],
        "target-space-id",
      ),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      },
    });
    expect(notesRepositoryMock.getBySpaceId).toHaveBeenCalledOnce();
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
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: [
        __createNote(),
      ],
    });
    notesRepositoryMock.getBySpaceId.mockResolvedValueOnce(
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
      notesRepositoryMock.getBySpaceId.mockResolvedValueOnce({
        error,
      });
    }

    await expect(
      copyMany(
        "source-space-id",
        [
          "first-note-id",
        ],
        "target-space-id",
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
    notesRepositoryMock.getBySpaceId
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
        "source-space-id",
        [
          "first-note-id",
        ],
        "target-space-id",
      ),
    ).resolves.toEqual({
      error,
    });
  });

  it("returns fatal when preparation loses a copy", async () => {
    notesRepositoryMock.getBySpaceId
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
        "source-space-id",
        [
          "first-note-id",
        ],
        "target-space-id",
      ),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });
});
