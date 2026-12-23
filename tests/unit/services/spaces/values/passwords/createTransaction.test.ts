/**
 * Initial vault metadata and key lifetime.
 *
 * @module-tag space/passwords
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Transaction } from "~~/server/types/transaction.js";

import { ARGON_PROFILE } from "~~/shared/constants/spaces/values/passwords/limits.js";

import createTransaction from "~~/server/services/spaces/values/passwords/__createTransaction.js";

const { runCreateTransaction, wrapServerKey } = vi.hoisted(() => ({
  runCreateTransaction: vi.fn(),
  wrapServerKey: vi.fn(),
}));
vi.mock("~~/server/repositories/spaces/values/passwords/index.js", () => ({
  default: {
    runCreateTransaction,
  },
}));
vi.mock("~~/server/services/spaces/values/passwords/__crypto/index.js", () => ({
  default: {
    wrapServerKey,
    getKeyFingerprint: () => Buffer.alloc(32),
  },
}));

const tx = {} as Transaction;
const cryptoContextId = crypto.randomUUID();

describe("createTransaction", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("persists client protection without generating a server envelope", async () => {
    const envelope = {
      profile: ARGON_PROFILE,
      iv: "iv",
      salt: "salt",
      wrapped: "wrapped",
      v: 1,
    } as const;
    await createTransaction(tx, "space", {
      mode: "master",
      cryptoContextId,
      envelope,
      fingerprint: "fingerprint",
    });
    expect(runCreateTransaction).toHaveBeenCalledWith(tx, {
      spaceId: "space",
      cryptoContextId,
      mode: "master",
      clientEnvelope: envelope,
      fingerprint: "fingerprint",
    });
    expect(wrapServerKey).not.toHaveBeenCalled();
  });

  it.each([
    true,
    false,
  ])("clears the generated key even on rollback (fail = %s)", async (fail) => {
    const envelope = {
      keyId: "server",
      iv: "iv",
      ciphertext: "wrapped",
    };
    wrapServerKey.mockReturnValue(envelope);
    if (fail) {
      runCreateTransaction.mockRejectedValueOnce(new Error("rollback"));
    }
    const pending = createTransaction(tx, "space", {
      mode: "server",
      cryptoContextId,
      envelope: null,
      fingerprint: null,
    });
    if (fail) {
      await expect(pending).rejects.toThrow("rollback");
    } else {
      await expect(pending).resolves.toEqual({
        data: {
          success: true,
        },
      });
    }

    expect(runCreateTransaction).toHaveBeenCalledWith(tx, {
      spaceId: "space",
      cryptoContextId,
      mode: "server",
      serverEnvelope: envelope,
      fingerprint: Buffer.alloc(32).toString("base64"),
    });
    expect(wrapServerKey.mock.calls[0]?.[1]).toEqual(Buffer.alloc(32));
  });
});
