import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import "~~/tests/helpers/repositories/__mockImports.js";

import runDeleteByUserIdTransaction from "~~/server/repositories/workspaces/__runDeleteByUserIdTransaction.js";

const { baseSettingsMock, settingsMock, valuesMock } = vi.hoisted(() => ({
  baseSettingsMock: vi.fn(),
  settingsMock: vi.fn(),
  valuesMock: vi.fn(),
}));

vi.mock("~~/server/repositories/workspaces/baseSettings/index.js", () => ({
  default: {
    runDeleteByWorkspaceIdTransaction: baseSettingsMock,
  },
}));

vi.mock("~~/server/repositories/workspaces/settings/_.js", () => ({
  default: {
    [WORKSPACE_TYPES.NOTES]: {
      runDeleteByWorkspaceIdTransaction: settingsMock,
    },
  },
}));

vi.mock(
  "~~/server/repositories/workspaces/values/__deleteValuesTransactionMap.js",
  () => ({
    default: {
      [WORKSPACE_TYPES.NOTES]: valuesMock,
    },
  }),
);

describe("workspaces repository runDeleteByUserIdTransaction", () => {
  const finalWhereMock = vi.fn(() => Promise.resolve());
  const tx = {
    delete: vi.fn(() => ({
      where: finalWhereMock,
    })),
    select: vi.fn(() => ({
      from: () => ({
        where: () =>
          Promise.resolve([
            {
              id: "workspace-id",
              type: WORKSPACE_TYPES.NOTES,
            },
          ]),
      }),
    })),
  } as unknown as Transaction;

  beforeEach(() => {
    vi.clearAllMocks();
    const success = {
      data: {
        success: true,
      },
    };
    valuesMock.mockResolvedValue(success);
    settingsMock.mockResolvedValue(success);
    baseSettingsMock.mockResolvedValue(success);
  });

  it("deletes values, settings and workspace rows in dependency order", async () => {
    const result = await runDeleteByUserIdTransaction(tx, "user-id");

    expect(valuesMock).toHaveBeenCalledWith(tx, "workspace-id");
    expect(settingsMock).toHaveBeenCalledWith(tx, "workspace-id");
    expect(baseSettingsMock).toHaveBeenCalledWith(tx, "workspace-id");
    expect(tx.delete).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: {
        success: true,
      },
    });
  });

  it("stops before deleting workspaces when child cleanup fails", async () => {
    const error = CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Values cleanup failed",
    });
    valuesMock.mockResolvedValue({
      error,
    });

    const result = await runDeleteByUserIdTransaction(tx, "user-id");

    expect(result).toEqual({
      error,
    });
    expect(settingsMock).not.toHaveBeenCalled();
    expect(baseSettingsMock).not.toHaveBeenCalled();
    expect(tx.delete).not.toHaveBeenCalled();
  });

  it.each([
    [
      "type settings",
      settingsMock,
    ],
    [
      "base settings",
      baseSettingsMock,
    ],
  ])("returns an error when %s cleanup fails", async (_name, cleanupMock) => {
    const error = CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Settings cleanup failed",
    });
    cleanupMock.mockResolvedValue({
      error,
    });

    const result = await runDeleteByUserIdTransaction(tx, "user-id");

    expect(result).toEqual({
      error,
    });
    expect(tx.delete).not.toHaveBeenCalled();
  });
});
