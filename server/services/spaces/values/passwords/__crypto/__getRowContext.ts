import type {
  DbPasswordEntry,
  DbPasswordVault,
} from "~~/server/types/spaces/values/passwords/index.js";

import context from "~~/shared/helpers/spaces/values/passwords/context.js";

/**
 * Bind an encrypted row to its vault, key generation and entry revision.
 *
 * @param vault - Owning vault
 * @param row - Entry identity and version
 * @return Authenticated data for both encryption and decryption
 */
export default function (
  vault: DbPasswordVault,
  row: Pick<DbPasswordEntry, "id" | "version">,
) {
  return context(
    "row",
    vault.cryptoContextId,
    vault.spaceId,
    row.id,
    vault.generation,
    row.version,
  );
}
