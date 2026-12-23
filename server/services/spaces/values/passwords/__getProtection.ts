import type { PasswordVaultProtection } from "~~/shared/types/spaces/values/passwords/index.js";

import PasswordsRepository from "~~/server/repositories/spaces/values/passwords/index.js";

import getSummary from "./__getSummary.js";

/**
 * Read the metadata needed to start an opening attempt.
 *
 * @param owner - Authenticated user ID
 * @param id - Requested space ID
 * @return Current opening metadata or a safe transaction failure
 */
export default function (owner: string, id: string) {
  return PasswordsRepository.transaction(
    owner,
    [
      id,
    ],
    async (get): Promise<PasswordVaultProtection> => {
      const { vault, store } = get(id);

      return {
        ...(await getSummary(vault, store)),
        cryptoContextId: vault.cryptoContextId,
        envelope: vault.clientEnvelope,
      };
    },
  );
}
