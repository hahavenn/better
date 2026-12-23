/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";
import type { SpaceDataToCreate } from "~~/shared/types/spaces/core.js";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import create from "~~/server/services/spaces/__create.js";

const {
  BaseSettingsRepositoryMock,
  NotesSettingsRepositoryMock,
  valuesCreateTransactionMapMock,
  spacesRepositoryMock,
} = vi.hoisted(() => ({
  BaseSettingsRepositoryMock: {
    runCreateTransaction: vi.fn(),
  },
  NotesSettingsRepositoryMock: {
    runCreateTransaction: vi.fn(),
  },
  valuesCreateTransactionMapMock: {
    notes: vi.fn(),
    passwords: vi.fn(),
  },
  spacesRepositoryMock: {
    create: vi.fn(),
    getById: vi.fn(),
  },
}));

vi.mock("~~/server/repositories/spaces/baseSettings/index.js", () => ({
  default: BaseSettingsRepositoryMock,
}));

vi.mock("~~/server/repositories/spaces/settings/_.js", () => ({
  default: {
    [SPACE_TYPES.NOTES]: NotesSettingsRepositoryMock,
  },
}));

vi.mock("~~/server/repositories/spaces/index.js", () => ({
  default: spacesRepositoryMock,
}));

vi.mock(
  "~~/server/services/spaces/values/notes/__createTransaction.js",
  () => ({
    default: valuesCreateTransactionMapMock.notes,
  }),
);
vi.mock("~~/server/services/spaces/values/passwords/index.js", () => ({
  default: {
    createTransaction: valuesCreateTransactionMapMock.passwords,
  },
}));

const __createBaseSpace = (
  overrides: Partial<SpaceDataToCreate> = {},
): SpaceDataToCreate =>
  ({
    baseSettings: {
      deleteRequiresPassword: false,
      pinned: false,
    },
    createdAt: null,
    description: null,
    id: null,
    name: "space",
    settings: {
      defaultExpanded: true,
      deleteNoteItemsWithoutConfirm: false,
      deleteNotesWithoutConfirm: false,
      progressBar: false,
    },
    tempId: "temp-space",
    type: SPACE_TYPES.NOTES,
    updatedAt: null,
    userId: "user-id",
    values: [],
    ...overrides,
  }) as SpaceDataToCreate;

describe("spaces service create", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    valuesCreateTransactionMapMock.notes.mockReset();

    spacesRepositoryMock.create.mockResolvedValue({
      data: {
        success: true,
      },
    });
  });

  it("creates space with generated id and default timestamps", async () => {
    const result = await create([
      __createBaseSpace(),
    ]);

    const created = spacesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.id).toMatch(UUID_V4_REGEX);
    expect(created?.name).toBe("space");
    expect(created?.userId).toBe("user-id");
    expect(created?.createdAt).toMatch(ISO_DATETIME_REGEX);
    expect(created?.updatedAt).toBe(created?.createdAt);
    // Settings are not passed to the spaces repository
    expect(created?.settings).toBeUndefined();
    // Base settings are not passed to the spaces repository
    expect(created?.baseSettings).toBeUndefined();
    // Values are not passed to the spaces repository
    expect(created?.values).toBeUndefined();

    expect(result).toEqual({
      failed: [],
      success: [
        {
          id: created?.id,
          tempId: "temp-space",
        },
      ],
    });
  });

  it("reuses provided createdAt for updatedAt", async () => {
    await create([
      __createBaseSpace({
        createdAt: "2026-01-01T00:00:00.000Z",
      }),
    ]);

    const created = spacesRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(created?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("generates monotonic timestamps for spaces created in one batch", async () => {
    await create([
      __createBaseSpace(),
      __createBaseSpace({
        tempId: "second-space",
      }),
    ]);

    const first = spacesRepositoryMock.create.mock.calls[0]?.[0];
    const second = spacesRepositoryMock.create.mock.calls[1]?.[0];
    expect(Date.parse(second?.createdAt ?? "")).toBeGreaterThan(
      Date.parse(first?.createdAt ?? ""),
    );
  });

  it("passes a values creation callback creating space values within the space transaction", async () => {
    const valuesCreate = vi.fn().mockResolvedValue({
      data: {
        success: true,
      },
    });
    valuesCreateTransactionMapMock.notes.mockImplementation(valuesCreate);

    await create([
      __createBaseSpace({
        values: [
          {
            afterId: null,
            canBeComplete: false,
            palette: null,
            createdAt: null,
            id: null,
            name: null,
            updatedAt: null,
            items: [],
            spaceId: null,
          },
        ],
      }),
    ]);

    const created = spacesRepositoryMock.create.mock.calls[0]?.[0];
    const runValuesCreate = spacesRepositoryMock.create.mock.calls[0]?.[3];
    expect(runValuesCreate).toBeTypeOf("function");

    const tx = {} as Transaction;
    await runValuesCreate?.(tx);

    expect(valuesCreate).toHaveBeenCalledWith(tx, created?.id, [
      {
        afterId: null,
        canBeComplete: false,
        palette: null,
        createdAt: null,
        id: null,
        name: null,
        updatedAt: null,
        items: [],
        spaceId: null,
      },
    ]);
  });

  it("binds empty notes to the registered adapter", async () => {
    await create([
      __createBaseSpace(),
    ]);
    const [space, , , bind] = spacesRepositoryMock.create.mock.calls[0] ?? [];
    const tx = {};
    await bind(tx);
    expect(valuesCreateTransactionMapMock.notes).toHaveBeenCalledWith(
      tx,
      space.id,
      [],
    );
  });

  it("passes a settings creation callback creating type-specific settings within the space transaction", async () => {
    await create([
      __createBaseSpace(),
    ]);

    const created = spacesRepositoryMock.create.mock.calls[0]?.[0];
    const runSettingsCreate = spacesRepositoryMock.create.mock.calls[0]?.[1];
    expect(runSettingsCreate).toBeTypeOf("function");

    const tx = {} as Transaction;
    await runSettingsCreate?.(tx);

    expect(
      NotesSettingsRepositoryMock.runCreateTransaction,
    ).toHaveBeenCalledWith(tx, {
      spaceId: created?.id,
      defaultExpanded: true,
      deleteNoteItemsWithoutConfirm: false,
      deleteNotesWithoutConfirm: false,
      progressBar: false,
    });
  });

  it("passes a base settings creation callback creating base settings within the space transaction", async () => {
    await create([
      __createBaseSpace({
        baseSettings: {
          deleteRequiresPassword: true,
          pinned: true,
        },
      }),
    ]);

    const created = spacesRepositoryMock.create.mock.calls[0]?.[0];
    const runBaseSettingsCreate =
      spacesRepositoryMock.create.mock.calls[0]?.[2];
    expect(runBaseSettingsCreate).toBeTypeOf("function");

    const tx = {} as Transaction;
    await runBaseSettingsCreate?.(tx);

    expect(
      BaseSettingsRepositoryMock.runCreateTransaction,
    ).toHaveBeenCalledWith(tx, {
      deleteRequiresPassword: true,
      spaceId: created?.id,
      pinned: true,
    });
  });

  it("creates space without a settings callback when settings are null", {
    tags: [
      "space/passwords",
    ],
  }, async () => {
    const values = {
      mode: "server",
      cryptoContextId: crypto.randomUUID(),
      envelope: null,
      fingerprint: null,
    } as const;
    await create([
      {
        ...__createBaseSpace(),
        type: SPACE_TYPES.PASSWORDS,
        baseSettings: {
          deleteRequiresPassword: true,
          pinned: false,
        },
        settings: null,
        values,
      },
    ]);
    const [space, , , bind] = spacesRepositoryMock.create.mock.calls[0] ?? [];
    const tx = {};
    await bind(tx);
    expect(valuesCreateTransactionMapMock.passwords).toHaveBeenCalledWith(
      tx,
      space.id,
      values,
    );
    expect(space).not.toHaveProperty("values");
    expect(spacesRepositoryMock.create.mock.calls[0]?.[1]).toBeUndefined();
    expect(
      NotesSettingsRepositoryMock.runCreateTransaction,
    ).not.toHaveBeenCalled();

    // Base settings are created for every space type regardless
    expect(spacesRepositoryMock.create.mock.calls[0]?.[2]).toBeTypeOf(
      "function",
    );
  });

  it("collects failed spaces and continues creating the rest", async () => {
    spacesRepositoryMock.create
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
      __createBaseSpace({
        tempId: "temp-1",
      }),
      __createBaseSpace({
        tempId: "temp-2",
      }),
    ]);

    expect(spacesRepositoryMock.create).toHaveBeenCalledTimes(2);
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
