import type { DbPasswordVault } from "~~/server/types/spaces/values/passwords/index.js";
import type { PasswordStorage } from "~~/server/types/spaces/values/passwords/storage.js";
import type { PasswordVaultSummary } from "~~/shared/types/spaces/values/passwords/index.js";

/**
 * Count committed entries using the same transaction as the vault revisions.
 *
 * @param vault - Locked vault
 * @param store - Operations scoped to this vault
 * @return Metadata safe for the locked view
 */
export default async function (
  vault: DbPasswordVault,
  store: PasswordStorage,
): Promise<PasswordVaultSummary> {
  const { mode, contentRevision, wrappingRevision, generation } = vault;

  return {
    mode,
    contentRevision,
    wrappingRevision,
    generation,
    count: await store.count(),
  };
}
