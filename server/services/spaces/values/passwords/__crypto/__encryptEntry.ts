import type {
  DbPasswordEntry,
  DbPasswordVault,
} from "~~/server/types/spaces/values/passwords/index.js";
import type { PasswordEntryFields } from "~~/shared/types/spaces/values/passwords/index.js";

import getRowContext from "./__getRowContext.js";
import seal from "./__seal.js";

/**
 * Encrypt all three fields under the destination row identity.
 *
 * @param vault - Vault and key generation that will own this row
 * @param key - Verified data key
 * @param identity - Final row ID, revision and timestamps
 * @param data - Plaintext entry fields
 * @return Encrypted row suitable for staging or publication
 */
export default function (
  vault: DbPasswordVault,
  key: Buffer,
  identity: Omit<
    DbPasswordEntry,
    "spaceId" | "generation" | "iv" | "ciphertext"
  >,
  data: PasswordEntryFields,
): DbPasswordEntry {
  const { login, password, description } = data;

  return {
    ...identity,
    spaceId: vault.spaceId,
    generation: vault.generation,
    ...seal(
      Buffer.from(
        JSON.stringify({
          login,
          password,
          description,
        }),
      ),
      key,
      getRowContext(vault, identity),
    ),
  };
}
