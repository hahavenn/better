import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/workspaces/__create.js";

const {
  BaseSettingsRepositoryMock,
  NotesSettingsRepositoryMock,
  valuesCreateTransactionMapMock,
  workspacesRepositoryMock,
} = vi.hoisted(() => ({
  BaseSettingsRepositoryMock: {
    runCreateTransaction: vi.fn(),
  },
  NotesSettingsRepositoryMock: {
    runCreateTransaction: vi.fn(),
  },
  valuesCreateTransactionMapMock: {} as Record<
    string,
    ReturnType<typeof vi.fn>
  >,
  workspacesRepositoryMock: {
    create: vi.fn(),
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

vi.mock(
  "~~/server/services/workspaces/values/__createTransactionMap.js",
  () => ({
    default: valuesCreateTransactionMapMock,
  }),
);

const __createBaseWorkspace = (
  overrides: Partial<WorkspaceDataToCreate> = {},
): WorkspaceDataToCreate =>
  ({
    baseSettings: {
      pinned: false,
    },
    createdAt: null,
    description: null,
    id: null,
    name: "workspace",
    settings: {
      defaultExpanded: true,
      deleteNoteValuesWithoutConfirm: false,
      deleteNotesWithoutConfirm: false,
      progressBar: false,
    },
    tempId: "temp-workspace",
    type: WORKSPACE_TYPES.NOTES,
    updatedAt: null,
    userId: "user-id",
    values: [],
    ...overrides,
  }) as WorkspaceDataToCreate;

describe("workspaces service create", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    valuesCreateTransactionMapMock[WORKSPACE_TYPES.NOTES] = vi.fn();

    workspacesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("creates workspace with generated id and default timestamps", async () => {
    const result = await create([
      __createBaseWorkspace(),
    ]);

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.id).toMatch(UUID_V4_REGEX);
    expect(created?.name).toBe("workspace");
    expect(created?.userId).toBe("user-id");
    expect(created?.createdAt).toMatch(ISO_DATETIME_REGEX);
    expect(created?.updatedAt).toBe(created?.createdAt);
    // Settings are not passed to the workspaces repository
    expect(created?.settings).toBeUndefined();
    // Base settings are not passed to the workspaces repository
    expect(created?.baseSettings).toBeUndefined();
    // Values are not passed to the workspaces repository
    expect(created?.values).toBeUndefined();

    expect(result).toEqual({
      failed: [],
      success: [
        {
          id: created?.id,
          tempId: "temp-workspace",
        },
      ],
    });
  });

  it("reuses provided createdAt for updatedAt", async () => {
    await create([
      __createBaseWorkspace({
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
    ]);

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(created?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("generates monotonic timestamps for workspaces created in one batch", async () => {
    await create([
      __createBaseWorkspace(),
      __createBaseWorkspace({
        tempId: "second-workspace",
      }),
    ]);

    const first = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    const second = workspacesRepositoryMock.create.mock.calls[1]?.[0];
    expect(Date.parse(second?.createdAt ?? "")).toBeGreaterThan(
      Date.parse(first?.createdAt ?? ""),
    );
  });

  it("passes a values creation callback creating workspace values within the workspace transaction", async () => {
    const valuesCreate = vi.fn().mockResolvedValue({
      data: {
        success: true,
      },
    });
    valuesCreateTransactionMapMock[WORKSPACE_TYPES.NOTES] = valuesCreate;

    await create([
      __createBaseWorkspace({
        values: [
          {
            afterId: null,
            canBeComplete: false,
            createdAt: null,
            id: null,
            name: null,
            updatedAt: null,
            values: [],
            workspaceId: null,
          },
        ],
      }),
    ]);

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    const runValuesCreate = workspacesRepositoryMock.create.mock.calls[0]?.[3];
    expect(runValuesCreate).toBeTypeOf("function");

    const tx = {} as Transaction;
    await runValuesCreate?.(tx);

    expect(valuesCreate).toHaveBeenCalledWith(tx, created?.id, [
      {
        afterId: null,
        canBeComplete: false,
        createdAt: null,
        id: null,
        name: null,
        updatedAt: null,
        values: [],
        workspaceId: null,
      },
    ]);
  });

  it("creates workspace without a values callback when there are no values", async () => {
    await create([
      __createBaseWorkspace(),
    ]);

    expect(workspacesRepositoryMock.create.mock.calls[0]?.[3]).toBeUndefined();
  });

  it("passes a settings creation callback creating type-specific settings within the workspace transaction", async () => {
    await create([
      __createBaseWorkspace(),
    ]);

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    const runSettingsCreate =
      workspacesRepositoryMock.create.mock.calls[0]?.[1];
    expect(runSettingsCreate).toBeTypeOf("function");

    const tx = {} as Transaction;
    await runSettingsCreate?.(tx);

    expect(
      NotesSettingsRepositoryMock.runCreateTransaction,
    ).toHaveBeenCalledWith(tx, {
      workspaceId: created?.id,
      defaultExpanded: true,
      deleteNoteValuesWithoutConfirm: false,
      deleteNotesWithoutConfirm: false,
      progressBar: false,
    });
  });

  it("passes a base settings creation callback creating base settings within the workspace transaction", async () => {
    await create([
      __createBaseWorkspace({
        baseSettings: {
          pinned: true,
        },
      }),
    ]);

    const created = workspacesRepositoryMock.create.mock.calls[0]?.[0];
    const runBaseSettingsCreate =
      workspacesRepositoryMock.create.mock.calls[0]?.[2];
    expect(runBaseSettingsCreate).toBeTypeOf("function");

    const tx = {} as Transaction;
    await runBaseSettingsCreate?.(tx);

    expect(
      BaseSettingsRepositoryMock.runCreateTransaction,
    ).toHaveBeenCalledWith(tx, {
      workspaceId: created?.id,
      pinned: true,
    });
  });

  it("creates workspace without a settings callback when settings are null", async () => {
    // A type without settings (or a not-yet-registered one) sends
    // `settings: null`; the value is not part of the current notes-only
    // create schema, so a widening cast is required
    await create([
      {
        ...__createBaseWorkspace(),
        settings: null,
      } as unknown as WorkspaceDataToCreate,
    ]);

    expect(workspacesRepositoryMock.create.mock.calls[0]?.[1]).toBeUndefined();
    expect(
      NotesSettingsRepositoryMock.runCreateTransaction,
    ).not.toHaveBeenCalled();

    // Base settings are created for every workspace type regardless
    expect(workspacesRepositoryMock.create.mock.calls[0]?.[2]).toBeTypeOf(
      "function",
    );
  });

  it("collects failed workspaces and continues creating the rest", async () => {
    workspacesRepositoryMock.create
      .mockResolvedValueOnce({
        error: {
          code: CustomError.codes.FATAL,
          message: "Fatal",
        },
      })
      .mockResolvedValue({
        data: {
          success: true,
        },
      });

    const result = await create([
      __createBaseWorkspace({
        tempId: "temp-1",
      }),
      __createBaseWorkspace({
        tempId: "temp-2",
      }),
    ]);

    expect(workspacesRepositoryMock.create).toHaveBeenCalledTimes(2);
    expect(result.failed).toEqual([
      {
        reason: "Fatal",
        tempId: "temp-1",
      },
    ]);
    expect(result.success).toHaveLength(1);
    expect(result.success[0]?.tempId).toBe("temp-2");
  });
});
