/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import createTransaction from "~~/server/services/spaces/values/notes/__createTransaction.js";

const { notesRepositoryMock, prepareToCreateMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    runCreateMultipleWithNoteItemsTransaction: vi.fn(),
  },
  prepareToCreateMock: vi.fn(),
}));

vi.mock("~~/server/repositories/spaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock("~~/server/services/spaces/values/notes/__prepareToCreate.js", () => ({
  default: prepareToCreateMock,
}));

const VALUES = [
  {
    afterId: null,
    canBeComplete: true,
    palette: null,
    createdAt: null,
    id: null,
    name: "Note",
    updatedAt: null,
    items: [],
    spaceId: null,
  },
];

describe("notes space values create transaction adapter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prepares Note items for the generated space and creates them in the transaction", async () => {
    const prepared = [
      {
        id: "note-id",
      },
    ];
    const repositoryResult = {
      data: {
        success: true,
      },
    };
    prepareToCreateMock.mockResolvedValue(prepared);
    notesRepositoryMock.runCreateMultipleWithNoteItemsTransaction.mockResolvedValue(
      repositoryResult,
    );
    const tx = {} as Transaction;

    const result = await createTransaction(tx, "space-id", VALUES);

    expect(prepareToCreateMock).toHaveBeenCalledWith([
      {
        ...VALUES[0],
        spaceId: "space-id",
      },
    ]);
    expect(
      notesRepositoryMock.runCreateMultipleWithNoteItemsTransaction,
    ).toHaveBeenCalledWith(tx, prepared);
    expect(result).toBe(repositoryResult);
  });

  it("skips preparation and writes for empty notes", async () => {
    await expect(
      createTransaction({} as Transaction, "space-id", []),
    ).resolves.toEqual({
      data: {
        success: true,
      },
    });
    expect(prepareToCreateMock).not.toHaveBeenCalled();
    expect(
      notesRepositoryMock.runCreateMultipleWithNoteItemsTransaction,
    ).not.toHaveBeenCalled();
  });

  it("passes the repository error through", async () => {
    const error = CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Fatal",
    });
    prepareToCreateMock.mockResolvedValue([]);
    notesRepositoryMock.runCreateMultipleWithNoteItemsTransaction.mockResolvedValue(
      {
        error,
      },
    );

    await expect(
      createTransaction({} as Transaction, "space-id", VALUES),
    ).resolves.toEqual({
      error,
    });
  });
});
