/**
 * Atomic password writes and operation receipts.
 *
 * @module-tag space/passwords
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

import execute from "~~/server/services/spaces/values/passwords/__execute.js";

const { transaction, unlockVault, encryptEntry } = vi.hoisted(() => ({
  transaction: vi.fn(),
  unlockVault: vi.fn(),
  encryptEntry: vi.fn(),
}));
vi.mock("~~/server/repositories/spaces/values/passwords/index.js", () => ({
  default: {
    transaction,
  },
}));
vi.mock("~~/server/services/spaces/values/passwords/__crypto/index.js", () => ({
  default: {
    unlockVault,
    encryptEntry,
  },
}));

const access = {
  generation: 1,
  contentRevision: 2,
  wrappingRevision: 3,
  mode: "server",
  dek: null,
} as const;
const command = {
  action: "create",
  body: {
    access,
    operationId: crypto.randomUUID(),
    fields: {
      login: "login",
      password: "fixture",
      description: "",
    },
  },
} as const;

/**
 * Simulate one locked repository transaction around the service callback.
 *
 * @param count - Number of committed entries before the request
 * @return Storage spies and an observable working key
 */
function setup(count: number) {
  const key = Buffer.alloc(32, 1);
  const vault = {
    ...access,
  };
  const store = {
    getOperation: vi.fn(),
    count: vi.fn().mockResolvedValue(count),
    insert: vi.fn(),
    save: vi.fn(),
    addOperation: vi.fn(),
    clear: vi.fn(),
    saveOperation: vi.fn(),
  };
  transaction.mockImplementationOnce((_owner, _ids, run) =>
    run(() => ({
      vault,
      store,
    })),
  );
  unlockVault.mockReturnValueOnce(key);

  return {
    key,
    store,
    vault,
  };
}

describe("execute", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
  });

  it("reserves the last slot and records the result without retaining the working key", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-01T00:00:00.000Z"));
    const { store, key, vault } = setup(99);
    encryptEntry.mockReturnValueOnce({
      ciphertext: "encrypted",
    });
    store.count
      .mockResolvedValueOnce(99)
      .mockResolvedValueOnce(99)
      .mockResolvedValue(100);
    const result = await execute("owner", "space", command);
    expect(transaction).toHaveBeenCalledWith(
      "owner",
      [
        "space",
        "space",
      ],
      expect.any(Function),
    );
    expect(unlockVault).toHaveBeenCalledWith(vault, access);
    expect(store.insert).toHaveBeenCalledWith([
      {
        ciphertext: "encrypted",
      },
    ]);
    expect(store.save).toHaveBeenCalledWith(
      expect.objectContaining({
        contentRevision: 3,
      }),
      new Date().toISOString(),
    );
    expect(store.addOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        operationId: command.body.operationId,
        expiresAt: "2026-11-02T00:00:00.000Z",
        state: "done",
      }),
    );
    expect(result).toMatchObject({
      summary: {
        count: 100,
        contentRevision: 3,
      },
    });
    expect(key).toEqual(Buffer.alloc(32));
  });

  it("rolls back a full destination without persisting a receipt", async () => {
    const { store, key } = setup(100);
    await expect(execute("owner", "space", command)).rejects.toMatchObject({
      ...PASSWORD_ERRORS.VAULT_FULL,
      available: 0,
    });
    expect(store.insert).not.toHaveBeenCalled();
    expect(store.addOperation).not.toHaveBeenCalled();
    expect(key).toEqual(Buffer.alloc(32));
  });

  it("cancels a pending batch and clears its staged protection", async () => {
    const { store, key } = setup(1);
    const { operationId } = command.body;
    store.getOperation.mockResolvedValue({
      operationId,
      kind: "rotate",
      state: "pending",
      offset: 1,
      protection: {
        mode: "master",
      },
    });
    await execute("owner", "space", {
      action: "cancel",
      body: {
        operationId,
        access,
      },
    });
    expect(store.clear).toHaveBeenCalledWith(operationId);
    expect(store.saveOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        state: "cancelled",
        protection: null,
      }),
    );
    expect(store.save).not.toHaveBeenCalled();
    expect(key).toEqual(Buffer.alloc(32));
  });
});
