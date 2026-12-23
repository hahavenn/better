/**
 * Server envelopes and authenticated row storage.
 *
 * @module-tag space/passwords
 */
import { randomBytes, randomUUID } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DbPasswordVault } from "~~/server/types/spaces/values/passwords/index.js";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

import protection from "~~/server/services/spaces/values/passwords/__crypto/index.js";

const access = {
  mode: "server",
  contentRevision: 1,
  generation: 1,
  wrappingRevision: 1,
  dek: null,
} as const;

/**
 * Initialize a server-managed vault with a disposable wrapping key.
 *
 * @return Persisted metadata, working key and a recoverable test key ring
 */
function createVault() {
  const ring = JSON.stringify({
    initial: randomBytes(32).toString("base64"),
  });
  vi.stubEnv("BETTER_PASSWORDS_KEK_RING", ring);
  vi.stubEnv("BETTER_PASSWORDS_ACTIVE_KEK_ID", "initial");
  const key = randomBytes(32);
  const cryptoContextId = randomUUID();
  const vault: DbPasswordVault = {
    cryptoContextId,
    spaceId: randomUUID(),
    mode: "server",
    clientEnvelope: null,
    serverEnvelope: protection.wrapServerKey(cryptoContextId, key),
    fingerprint: protection.getKeyFingerprint(key).toString("base64"),
    contentRevision: 1,
    generation: 1,
    wrappingRevision: 1,
  };

  return {
    vault,
    key,
    ring,
  };
}

describe("Password storage protection", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the stored key ID after active key changes and recovers after ring restoration", () => {
    const { vault, key, ring } = createVault();
    vi.stubEnv("BETTER_PASSWORDS_ACTIVE_KEK_ID", "new");
    vi.stubEnv("BETTER_PASSWORDS_KEK_RING", "{}");
    expect(() => protection.unlockVault(vault, access)).toThrow(
      PASSWORD_ERRORS.SERVER_KEY_UNAVAILABLE.message,
    );
    vi.stubEnv("BETTER_PASSWORDS_KEK_RING", ring);
    expect(protection.unlockVault(vault, access)).toEqual(key);
  });

  it("clears rejected key bytes", () => {
    const { vault } = createVault();
    const wrong = randomBytes(32);
    expect(() => protection.verifyKey(wrong, vault.fingerprint)).toThrow(
      PASSWORD_ERRORS.INVALID_ACCESS.message,
    );
    expect(wrong).toEqual(Buffer.alloc(32));
  });

  it("checks the entry ID, version and vault generation on reads", () => {
    const { vault, key } = createVault();
    const timestamp = new Date().toISOString();
    const fields = {
      login: "Example",
      password: "Synthetic",
      description: "Text",
    };
    const row = protection.encryptEntry(
      vault,
      key,
      {
        id: randomUUID(),
        version: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      fields,
    );
    expect(protection.decryptEntry(vault, key, row)).toEqual(fields);

    expect(() =>
      protection.decryptEntry(vault, key, {
        ...row,
        version: 2,
      }),
    ).toThrow();
    expect(() =>
      protection.decryptEntry(vault, key, {
        ...row,
        id: randomUUID(),
      }),
    ).toThrow();
    expect(() =>
      protection.decryptEntry(
        {
          ...vault,
          generation: 2,
        },
        key,
        row,
      ),
    ).toThrow();
    expect(() =>
      protection.decryptEntry(
        {
          ...vault,
          spaceId: randomUUID(),
        },
        key,
        row,
      ),
    ).toThrow();
  });
});
