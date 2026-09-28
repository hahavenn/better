import { beforeEach, describe, expect, it, vi } from "vitest";

import type {
  DbNote,
  DbNoteWithValues,
} from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import duplicate from "~~/server/services/workspaces/values/notes/__duplicate.js";

const {
  notesValuesServiceMock,
  notesRepositoryMock,
  prepareToCreateMock,
  workspacesRepositoryMock,
  __getByIdMock,
} = vi.hoisted(() => ({
  notesValuesServiceMock: {
    getByNoteId: vi.fn(),
  },
  notesRepositoryMock: {
    create: vi.fn(),
    runSetAfterIdByIdTransaction: vi.fn(),
  },
  prepareToCreateMock: vi.fn(),
  workspacesRepositoryMock: {
    runTouchByIdTransaction: vi.fn(),
  },
  __getByIdMock: vi.fn(),
}));

vi.mock("~~/server/services/workspaces/values/notes/__getById.js", () => ({
  default: __getByIdMock,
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

const __createBaseNote = (overrides: Partial<DbNote> = {}): DbNote =>
  ({
    afterId: "predecessor-id",
    canBeComplete: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    id: "original-id",
    name: "note",
    updatedAt: "2026-01-01T00:00:00.000Z",
    workspaceId: "workspace-id",
    ...overrides,
  }) as DbNote;

const __createBaseNoteValue = (
  overrides: Partial<DbNoteValue> = {},
): DbNoteValue =>
  ({
    complete: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    id: "note-value-id",
    noteId: "original-id",
    type: "text",
    updatedAt: "2026-01-01T00:00:00.000Z",
    value: "value",
    ...overrides,
  }) as DbNoteValue;

const __createBaseDuplicate = (
  overrides: Partial<DbNoteWithValues> = {},
): DbNoteWithValues =>
  ({
    afterId: "predecessor-id",
    canBeComplete: true,
    createdAt: "2026-09-28T12:00:00.000Z",
    id: "duplicate-id",
    name: "note",
    updatedAt: "2026-09-28T12:00:00.000Z",
    values: [
      {
        complete: true,
        createdAt: "2026-09-28T12:00:00.000Z",
        id: "duplicate-value-id",
        noteId: "duplicate-id",
        type: "text",
        updatedAt: "2026-09-28T12:00:00.000Z",
        value: "value",
      },
    ],
    workspaceId: "workspace-id",
    ...overrides,
  }) as DbNoteWithValues;

describe("notes service duplicate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("builds the full copy with the original's afterId and returns the prepared duplicate", async () => {
    const original = __createBaseNote();
    const originalValues = [
      __createBaseNoteValue(),
      __createBaseNoteValue({
        complete: false,
        id: "another-note-value-id",
        value: "another value",
      }),
    ];
    const duplicatePrepared = __createBaseDuplicate();

    __getByIdMock.mockResolvedValue({
      data: original,
    });
    notesValuesServiceMock.getByNoteId.mockResolvedValue({
      data: originalValues,
    });
    prepareToCreateMock.mockResolvedValue([
      duplicatePrepared,
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    const result = await duplicate("original-id", "workspace-id");

    expect(__getByIdMock).toHaveBeenCalledWith("original-id");
    expect(notesValuesServiceMock.getByNoteId).toHaveBeenCalledWith(
      "original-id",
    );

    // The copy repeats the original's content and takes its place in the
    // `afterId` chain (its values are full copies with fresh identity)
    expect(prepareToCreateMock).toHaveBeenCalledWith([
      {
        afterId: original.afterId,
        canBeComplete: original.canBeComplete,
        createdAt: null,
        name: original.name,
        updatedAt: null,
        values: [
          {
            complete: true,
            createdAt: null,
            type: "text",
            updatedAt: null,
            value: "value",
          },
          {
            complete: false,
            createdAt: null,
            type: "text",
            updatedAt: null,
            value: "another value",
          },
        ],
        workspaceId: original.workspaceId,
      },
    ]);

    expect(notesRepositoryMock.create).toHaveBeenCalledWith(
      [
        duplicatePrepared,
      ],
      expect.any(Function),
    );

    expect(result).toEqual({
      data: duplicatePrepared,
    });
  });

  it("re-links the original after the copy and touches the workspace within the create transaction", async () => {
    const original = __createBaseNote();
    const duplicatePrepared = __createBaseDuplicate();

    __getByIdMock.mockResolvedValue({
      data: original,
    });
    notesValuesServiceMock.getByNoteId.mockResolvedValue({
      data: [],
    });
    prepareToCreateMock.mockResolvedValue([
      duplicatePrepared,
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });

    await duplicate("original-id", "workspace-id");

    const cascade = notesRepositoryMock.create.mock.calls[0]?.[1];
    expect(typeof cascade).toBe("function");

    const tx = {} as Parameters<
      typeof notesRepositoryMock.runSetAfterIdByIdTransaction
    >[0];
    await cascade?.(tx);

    expect(
      notesRepositoryMock.runSetAfterIdByIdTransaction,
    ).toHaveBeenCalledTimes(1);
    expect(
      notesRepositoryMock.runSetAfterIdByIdTransaction,
    ).toHaveBeenCalledWith(
      tx,
      original.id,
      duplicatePrepared.id,
      duplicatePrepared.updatedAt,
    );
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledTimes(1);
    expect(
      workspacesRepositoryMock.runTouchByIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id", duplicatePrepared.updatedAt);
  });

  it("returns the getById error when reading the original fails", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    __getByIdMock.mockResolvedValue({
      error,
    });

    const result = await duplicate("original-id", "workspace-id");

    expect(result).toEqual({
      error,
    });
    expect(notesValuesServiceMock.getByNoteId).not.toHaveBeenCalled();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("returns a fatal error when the original is not found", async () => {
    __getByIdMock.mockResolvedValue({
      data: undefined,
    });

    const result = await duplicate("original-id", "workspace-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(notesValuesServiceMock.getByNoteId).not.toHaveBeenCalled();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("returns the getByNoteId error when reading the original's values fails", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    __getByIdMock.mockResolvedValue({
      data: __createBaseNote(),
    });
    notesValuesServiceMock.getByNoteId.mockResolvedValue({
      error,
    });

    const result = await duplicate("original-id", "workspace-id");

    expect(result).toEqual({
      error,
    });
    expect(prepareToCreateMock).not.toHaveBeenCalled();
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("returns a fatal error when nothing was prepared", async () => {
    __getByIdMock.mockResolvedValue({
      data: __createBaseNote(),
    });
    notesValuesServiceMock.getByNoteId.mockResolvedValue({
      data: [],
    });
    prepareToCreateMock.mockResolvedValue([]);

    const result = await duplicate("original-id", "workspace-id");

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(notesRepositoryMock.create).not.toHaveBeenCalled();
  });

  it("returns the create error as is", async () => {
    const error = {
      code: CustomError.codes.FATAL,
      message: "Fatal",
    };
    __getByIdMock.mockResolvedValue({
      data: __createBaseNote(),
    });
    notesValuesServiceMock.getByNoteId.mockResolvedValue({
      data: [],
    });
    prepareToCreateMock.mockResolvedValue([
      __createBaseDuplicate(),
    ]);
    notesRepositoryMock.create.mockResolvedValue({
      error,
    });

    const result = await duplicate("original-id", "workspace-id");

    expect(result).toEqual({
      error,
    });
  });
});
