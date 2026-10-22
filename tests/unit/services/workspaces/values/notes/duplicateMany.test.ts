import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import duplicateMany from "~~/server/services/workspaces/values/notes/__duplicateMany.js";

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
    workspaceId: "workspace-id",
    ...overrides,
  }) as DbNoteWithValues;

const __createDuplicate = (
  overrides: Partial<DbNoteWithValues> = {},
): DbNoteWithValues =>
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
    workspacesRepositoryMock.runTouchByIdTransaction.mockResolvedValue(
      undefined,
    );
  });

  it("duplicates selected notes in source display order and builds one transaction callback", async () => {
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

    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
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
      data: {
        success: true,
      },
    });

    const result = await duplicateMany("workspace-id", [
      "third-note-id",
      "first-note-id",
    ]);

    expect(prepareToCreateMock).toHaveBeenCalledWith(
      [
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
          workspaceId: "workspace-id",
        },
        {
          afterId: "second-note-id",
          canBeComplete: true,
          createdAt: null,
          name: "Third note",
          updatedAt: null,
          values: [],
          workspaceId: "workspace-id",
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
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", thirdDuplicate.updatedAt);
  });

  it("duplicates every note when ids are null", async () => {
    const original = __createNote();
    const duplicate = __createDuplicate();
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [
        original,
      ],
    });
    prepareToCreateMock.mockResolvedValue([
      duplicate,
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await expect(duplicateMany("workspace-id", null)).resolves.toEqual({
      data: [
        duplicate,
      ],
    });
  });

  it("returns an empty result without creating when duplicate-all targets an empty workspace", async () => {
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [],
    });

    await expect(duplicateMany("workspace-id", null)).resolves.toEqual({
      data: [],
    });
    expect(prepareToCreateMock).not.toHaveBeenCalled();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("returns not found before writing when a selected id is outside the workspace", async () => {
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [
        __createNote(),
      ],
    });

    await expect(
      duplicateMany("workspace-id", [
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

  it("passes the workspace read error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      error,
    });

    await expect(
      duplicateMany("workspace-id", [
        "first-note-id",
      ]),
    ).resolves.toEqual({
      error,
    });
  });

  it("returns fatal when preparation loses a target", async () => {
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [
        __createNote(),
      ],
    });
    prepareToCreateMock.mockResolvedValue([]);

    await expect(
      duplicateMany("workspace-id", [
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
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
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
      duplicateMany("workspace-id", [
        "first-note-id",
      ]),
    ).resolves.toEqual({
      error,
    });
  });
});
