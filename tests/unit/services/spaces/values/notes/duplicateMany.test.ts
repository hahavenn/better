/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import duplicateMany from "~~/server/services/spaces/values/notes/__duplicateMany.js";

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
    spaceId: "space-id",
    ...overrides,
  }) as NoteBaseWithItems;

const __createDuplicate = (
  overrides: Partial<NoteBaseWithItems> = {},
): NoteBaseWithItems =>
  __createNote({
    createdAt: "2026-10-22T10:00:00.000Z",
    id: "first-duplicate-id",
    updatedAt: "2026-10-22T10:00:00.000Z",
    ...overrides,
  });

describe("notes service duplicateMany", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    notesRepositoryMock.runSetAfterIdByIdTransaction.mockResolvedValue(
      undefined,
    );
    spacesRepositoryMock.runTouchByIdTransaction.mockResolvedValue(undefined);
  });

  it("duplicates selected notes in source display order and builds one transaction callback", async () => {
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
      afterId: "first-note-id",
      id: "second-note-id",
      name: "Second note",
    });
    const third = __createNote({
      afterId: "second-note-id",
      id: "third-note-id",
      name: "Third note",
    });
    const firstDuplicate = __createDuplicate();
    const thirdDuplicate = __createDuplicate({
      afterId: "second-note-id",
      createdAt: "2026-10-22T10:00:00.001Z",
      id: "third-duplicate-id",
      name: "Third note",
      updatedAt: "2026-10-22T10:00:00.001Z",
    });

    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: [
        third,
        first,
        second,
      ],
    });
    prepareToCreateMock.mockResolvedValue([
      firstDuplicate,
      thirdDuplicate,
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      data: [
        firstDuplicate,
        thirdDuplicate,
      ],
    });

    const result = await duplicateMany("space-id", [
      "third-note-id",
      "first-note-id",
    ]);

    expect(prepareToCreateMock).toHaveBeenCalledWith(
      [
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
          spaceId: "space-id",
        },
        {
          afterId: "second-note-id",
          canBeComplete: true,
          palette: null,
          createdAt: null,
          name: "Third note",
          updatedAt: null,
          items: [],
          spaceId: "space-id",
        },
      ],
      {
        existingNoteIds: new Set([
          "third-note-id",
          "first-note-id",
          "second-note-id",
        ]),
      },
    );
    expect(notesRepositoryMock.create).toHaveBeenCalledWith(
      [
        firstDuplicate,
        thirdDuplicate,
      ],
      expect.any(Function),
    );
    expect(result).toEqual({
      data: [
        firstDuplicate,
        thirdDuplicate,
      ],
    });

    const cascade = notesRepositoryMock.create.mock.calls[0]?.[1];
    const tx = {};
    await cascade?.(tx);

    expect(notesRepositoryMock.runSetAfterIdByIdTransaction.mock.calls).toEqual(
      [
        [
          tx,
          "first-note-id",
          "first-duplicate-id",
          thirdDuplicate.updatedAt,
        ],
        [
          tx,
          "third-note-id",
          "third-duplicate-id",
          thirdDuplicate.updatedAt,
        ],
      ],
    );
    expect(spacesRepositoryMock.runTouchByIdTransaction).toHaveBeenCalledWith(
      tx,
      "space-id",
      thirdDuplicate.updatedAt,
    );
  });

  it("duplicates every note when ids are null", async () => {
    const original = __createNote();
    const duplicate = __createDuplicate();
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: [
        original,
      ],
    });
    prepareToCreateMock.mockResolvedValue([
      duplicate,
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      data: [
        duplicate,
      ],
    });

    await expect(duplicateMany("space-id", null)).resolves.toEqual({
      data: [
        duplicate,
      ],
    });
  });

  it("returns an empty result without creating when duplicate-all targets an empty space", async () => {
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: [],
    });

    await expect(duplicateMany("space-id", null)).resolves.toEqual({
      data: [],
    });
    expect(prepareToCreateMock).not.toHaveBeenCalled();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("returns not found before writing when a selected id is outside the space", async () => {
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: [
        __createNote(),
      ],
    });

    await expect(
      duplicateMany("space-id", [
        "first-note-id",
        "missing-note-id",
      ]),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      },
    });
    expect(prepareToCreateMock).not.toHaveBeenCalled();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("passes the space read error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      error,
    });

    await expect(
      duplicateMany("space-id", [
        "first-note-id",
      ]),
    ).resolves.toEqual({
      error,
    });
  });

  it("returns fatal when preparation loses a target", async () => {
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: [
        __createNote(),
      ],
    });
    prepareToCreateMock.mockResolvedValue([]);

    await expect(
      duplicateMany("space-id", [
        "first-note-id",
      ]),
    ).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("passes the create error through", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    notesRepositoryMock.getBySpaceId.mockResolvedValue({
      data: [
        __createNote(),
      ],
    });
    prepareToCreateMock.mockResolvedValue([
      __createDuplicate(),
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      error,
    });

    await expect(
      duplicateMany("space-id", [
        "first-note-id",
      ]),
    ).resolves.toEqual({
      error,
    });
  });
});
