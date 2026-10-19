import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import createTransaction from "~~/server/services/workspaces/values/notes/__createTransaction.js";

const { notesRepositoryMock, prepareToCreateMock } = vi.hoisted(() => ({
  notesRepositoryMock: {
    runCreateMultipleWithNotesValuesTransaction: vi.fn(),
  },
  prepareToCreateMock: vi.fn(),
}));

vi.mock("~~/server/repositories/workspaces/values/notes/index.js", () => ({
  default: notesRepositoryMock,
}));

vi.mock(
  "~~/server/services/workspaces/values/notes/__prepareToCreate.js",
  () => ({
    default: prepareToCreateMock,
  }),
);

const VALUES = [
  {
    afterId: null,
    canBeComplete: true,
    createdAt: null,
    id: null,
    name: "Note",
    updatedAt: null,
    values: [],
    workspaceId: null,
  },
];

describe("notes workspace values create transaction adapter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prepares Notes values for the generated workspace and creates them in the transaction", async () => {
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
    notesRepositoryMock.runCreateMultipleWithNotesValuesTransaction.mockResolvedValue(
      repositoryResult,
    );
    const tx = {} as Transaction;

    const result = await createTransaction(tx, "workspace-id", VALUES);

    expect(prepareToCreateMock).toHaveBeenCalledWith([
      {
        ...VALUES[0],
        workspaceId: "workspace-id",
      },
    ]);
    expect(
      notesRepositoryMock.runCreateMultipleWithNotesValuesTransaction,
    ).toHaveBeenCalledWith(tx, prepared);
    expect(result).toBe(repositoryResult);
  });

  it("passes the repository error through", async () => {
    const error = CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Fatal",
    });
    prepareToCreateMock.mockResolvedValue([]);
    notesRepositoryMock.runCreateMultipleWithNotesValuesTransaction.mockResolvedValue(
      {
        error,
      },
    );

    await expect(
      createTransaction({} as Transaction, "workspace-id", []),
    ).resolves.toEqual({
      error,
    });
  });
});
