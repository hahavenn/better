import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import deleteById from "~~/server/services/workspaces/__deleteById.js";

const {
  BaseSettingsRepositoryMock,
  NotesSettingsRepositoryMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  BaseSettingsRepositoryMock: {
    runDeleteByWorkspaceIdTransaction: vi.fn(),
  },
  NotesSettingsRepositoryMock: {
    runDeleteByWorkspaceIdTransaction: vi.fn(),
  },
  workspacesRepositoryMock: {
    deleteById: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/workspaces/baseSettings/index.js", () => ({
  default: BaseSettingsRepositoryMock,
}));

vi.mock("~~/server/repositories/workspaces/settings/_.js", () => ({
  default: {
    [WORKSPACE_TYPES.NOTES]: NotesSettingsRepositoryMock,
  },
}));

vi.mock("~~/server/repositories/workspaces/index.js", () => ({
  default: workspacesRepositoryMock,
}));

describe("workspaces service deleteById", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    workspacesRepositoryMock.getById.mockResolvedValue({
      data: {
        type: WORKSPACE_TYPES.NOTES,
      },
    });
    workspacesRepositoryMock.deleteById.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("fetches workspace type and delegates to repository with a settings deletion callback", async () => {
    const data = {
      success: true,
    };
    workspacesRepositoryMock.deleteById.mockResolvedValue({
      data,
    });

    const result = await deleteById("workspace-id");

    expect(workspacesRepositoryMock.getById).toHaveBeenCalledWith(
      "workspace-id",
      [
        "type",
      ],
    );
    expect(workspacesRepositoryMock.deleteById).toHaveBeenCalledTimes(1);

    const runSettingsDelete =
      workspacesRepositoryMock.deleteById.mock.calls[0]?.[1];
    expect(runSettingsDelete).toBeTypeOf("function");

    const tx = {} as Transaction;
    await runSettingsDelete?.(tx);
    expect(
      NotesSettingsRepositoryMock.runDeleteByWorkspaceIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id");

    // Base settings deletion callback is always passed
    const runBaseSettingsDelete =
      workspacesRepositoryMock.deleteById.mock.calls[0]?.[2];
    expect(runBaseSettingsDelete).toBeTypeOf("function");

    await runBaseSettingsDelete?.(tx);
    expect(
      BaseSettingsRepositoryMock.runDeleteByWorkspaceIdTransaction,
    ).toHaveBeenCalledWith(tx, "workspace-id");

    expect(result).toEqual({
      data,
    });
  });

  it("passes no settings deletion callback for workspace type without settings", async () => {
    workspacesRepositoryMock.getById.mockResolvedValue({
      data: {
        type: "type-without-settings",
      },
    });

    await deleteById("workspace-id");

    expect(workspacesRepositoryMock.deleteById).toHaveBeenCalledWith(
      "workspace-id",
      undefined,
      expect.any(Function),
    );
    expect(
      NotesSettingsRepositoryMock.runDeleteByWorkspaceIdTransaction,
    ).not.toHaveBeenCalled();
  });

  it("passes workspace type lookup error through without deleting", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    workspacesRepositoryMock.getById.mockResolvedValue({
      error,
    });

    const result = await deleteById("workspace-id");

    expect(result).toEqual({
      error,
    });
    expect(workspacesRepositoryMock.deleteById).not.toHaveBeenCalled();
  });

  it("passes repository delete error through", async () => {
    const error = {
      code: CustomError.codes.RETRY,
      message: "Try again later",
    };
    workspacesRepositoryMock.deleteById.mockResolvedValue({
      error,
    });

    const result = await deleteById("workspace-id");

    expect(result).toEqual({
      error,
    });
  });
});
