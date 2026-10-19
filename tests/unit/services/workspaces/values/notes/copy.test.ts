import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  DbNote,
  DbNoteWithValues,
} from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import copy from "~~/server/services/workspaces/values/notes/__copy.js";

const {
  getByIdMock,
  notesRepositoryMock,
  notesValuesServiceMock,
  prepareToCreateMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  getByIdMock: vi.fn(),
  notesRepositoryMock: {
    create: vi.fn(),
    getByWorkspaceId: vi.fn(),
    runSetAfterIdByIdTransaction: vi.fn(),
  },
  notesValuesServiceMock: {
    getByNoteId: vi.fn(),
  },
  prepareToCreateMock: vi.fn(),
  workspacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
}));

vi.mock("~~/server/services/workspaces/values/notes/__getById.js", () => ({
  default: getByIdMock,
}));
vi.mock(
  "~~/server/services/workspaces/values/notes/__prepareToCreate.js",
  () => ({
    default: prepareToCreateMock,
  }),
);
vi.mock(
  "~~/server/services/workspaces/values/notes/values/notesValues/index.js",
  () => ({
    default: notesValuesServiceMock,
  }),
);
vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));
vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

const SOURCE_NOTE = {
  afterId: "source-predecessor-id",
  canBeComplete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "source-note-id",
  name: "Source note",
  updatedAt: "2026-01-01T00:00:00.000Z",
  workspaceId: "source-workspace-id",
} as DbNote;

const SOURCE_VALUE = {
  complete: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  id: "source-value-id",
  noteId: SOURCE_NOTE.id,
  type: "text",
  updatedAt: "2026-01-01T00:00:00.000Z",
  value: "Source value",
} as DbNoteValue;

const COPY = {
  afterId: null,
  canBeComplete: true,
  createdAt: "2026-10-19T12:00:00.000Z",
  id: "copy-id",
  name: "Source note",
  updatedAt: "2026-10-19T12:00:00.000Z",
  values: [
    {
      complete: true,
      createdAt: "2026-10-19T12:00:00.000Z",
      id: "copy-value-id",
      noteId: "copy-id",
      type: "text",
      updatedAt: "2026-10-19T12:00:00.000Z",
      value: "Source value",
    },
  ],
  workspaceId: "target-workspace-id",
} as DbNoteWithValues;

describe("notes service copy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getByIdMock.mockResolvedValue({
      data: SOURCE_NOTE,
    });
    notesValuesServiceMock.getByNoteId.mockResolvedValue({
      data: [
        SOURCE_VALUE,
      ],
    });
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [],
    });
    prepareToCreateMock.mockResolvedValue([
      COPY,
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("prepares a full copy for the target workspace and returns it", async () => {
    const result = await copy(SOURCE_NOTE.id, "target-workspace-id");

    expect(getByIdMock).toHaveBeenCalledWith(SOURCE_NOTE.id);
    expect(notesValuesServiceMock.getByNoteId).toHaveBeenCalledWith(
      SOURCE_NOTE.id,
    );
    expect(notesRepositoryMock.getByWorkspaceId).toHaveBeenCalledWith(
      "target-workspace-id",
    );
    expect(prepareToCreateMock).toHaveBeenCalledWith([
      {
        afterId: null,
        canBeComplete: true,
        createdAt: null,
        name: "Source note",
        updatedAt: null,
        values: [
          {
            complete: true,
            createdAt: null,
            type: "text",
            updatedAt: null,
            value: "Source value",
          },
        ],
        workspaceId: "target-workspace-id",
      },
    ]);
    expect(result).toEqual({
      data: COPY,
    });
  });

  it("re-links the previous first note and touches the target in the transaction", async () => {
    const previousFirst = {
      ...COPY,
      createdAt: "2026-01-02T00:00:00.000Z",
      id: "previous-first-id",
      updatedAt: "2026-01-02T00:00:00.000Z",
      values: [],
    };
    const previousSecond = {
      ...previousFirst,
      afterId: previousFirst.id,
      id: "previous-second-id",
    };
    notesRepositoryMock.getByWorkspaceId.mockResolvedValue({
      data: [
        previousSecond,
        previousFirst,
      ],
    });

    await copy(SOURCE_NOTE.id, "target-workspace-id");

    const transactionCallback = notesRepositoryMock.create.mock.calls[0]?.[1];
    const tx = {};
    await transactionCallback?.(tx);

    expect(
      notesRepositoryMock.runSetAfterIdByIdTransaction,
    ).toHaveBeenCalledWith(tx, previousFirst.id, COPY.id, COPY.updatedAt);
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "target-workspace-id", COPY.updatedAt);
  });

  it("only touches an empty target workspace in the transaction", async () => {
    await copy(SOURCE_NOTE.id, "target-workspace-id");

    const transactionCallback = notesRepositoryMock.create.mock.calls[0]?.[1];
    await transactionCallback?.({});

    expect(
      notesRepositoryMock.runSetAfterIdByIdTransaction,
    ).not.toHaveBeenCalled();
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledOnce();
  });

  it.each([
    [
      "source note",
      getByIdMock,
    ],
    [
      "source values",
      notesValuesServiceMock.getByNoteId,
    ],
    [
      "target notes",
      notesRepositoryMock.getByWorkspaceId,
    ],
    [
      "create",
      notesRepositoryMock.create,
    ],
  ])("passes through an error from %s", async (_name, failingMock) => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    failingMock.mockResolvedValueOnce({
      error,
    });

    const result = await copy(SOURCE_NOTE.id, "target-workspace-id");

    expect(result).toEqual({
      error,
    });
  });

  it("returns a fatal error when the source note is missing", async () => {
    getByIdMock.mockResolvedValue({
      data: undefined,
    });

    await expect(copy(SOURCE_NOTE.id, "target-workspace-id")).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });

  it("returns a fatal error when preparation yields no copy", async () => {
    prepareToCreateMock.mockResolvedValue([]);

    await expect(copy(SOURCE_NOTE.id, "target-workspace-id")).resolves.toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
  });
});
