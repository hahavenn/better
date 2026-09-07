import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import __createSQLiteError from "~~/tests/helpers/repositories/__createSQLiteError.js";
import { loggerMock } from "~~/tests/helpers/repositories/__mockImports.js";

import __runDeleteByWorkspaceIdTransaction from "~~/server/repositories/workspaces/settings/notes/__runDeleteByWorkspaceIdTransaction.js";

describe("NotesSettings repository runDeleteByWorkspaceIdTransaction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns success when delete commits", async () => {
    const tx = {
      delete: vi.fn(() => ({
        where: () => Promise.resolve(),
      })),
    } as unknown as Transaction;

    const result = await __runDeleteByWorkspaceIdTransaction(
      tx,
      "workspace-id",
    );

    expect(result).toEqual({
      data: {
        success: true,
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("returns CustomError as is when thrown inside transaction", async () => {
    const customError = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "Custom failure",
    });
    const tx = {
      delete: vi.fn(() => ({
        where: () => {
          throw customError;
        },
      })),
    } as unknown as Transaction;

    const result = await __runDeleteByWorkspaceIdTransaction(
      tx,
      "workspace-id",
    );

    expect(result).toEqual({
      error: customError,
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("rethrows SQLITE_BUSY for the outer transaction to handle", async () => {
    const tx = {
      delete: vi.fn(() => ({
        where: () => {
          throw __createSQLiteError("SQLITE_BUSY");
        },
      })),
    } as unknown as Transaction;

    await expect(
      __runDeleteByWorkspaceIdTransaction(tx, "workspace-id"),
    ).rejects.toMatchObject({
      cause: {
        code: "SQLITE_BUSY",
      },
    });
    expect(loggerMock).not.toHaveBeenCalled();
  });

  it("logs and returns fatal error on other sqlite error codes", async () => {
    const tx = {
      delete: vi.fn(() => ({
        where: () => {
          throw __createSQLiteError("SQLITE_CONSTRAINT");
        },
      })),
    } as unknown as Transaction;

    const result = await __runDeleteByWorkspaceIdTransaction(
      tx,
      "workspace-id",
    );

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock).toHaveBeenCalledWith("SQLITE_CONSTRAINT", {
      type: LOG_TYPES.SQLITE,
    });
  });

  it("logs and returns fatal error on non-sqlite error", async () => {
    const plainError = new Error("unexpected failure");
    const tx = {
      delete: vi.fn(() => ({
        where: () => {
          throw plainError;
        },
      })),
    } as unknown as Transaction;

    const result = await __runDeleteByWorkspaceIdTransaction(
      tx,
      "workspace-id",
    );

    expect(result).toEqual({
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    });
    expect(loggerMock.mock.calls[0]?.[0]).toBe(plainError);
  });
});
