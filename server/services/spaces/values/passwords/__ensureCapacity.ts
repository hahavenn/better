import type { PasswordStorage } from "~~/server/types/spaces/values/passwords/storage.js";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";
import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

/**
 * Check the destination capacity under the parent lock.
 *
 * @param store - Destination vault operations
 * @param amount - Additional committed entries
 * @throws A conflict with the available count if the full batch cannot fit
 */
export default async function (store: PasswordStorage, amount: number) {
  const available = MAX_PASSWORD_ENTRIES - (await store.count());

  if (available < amount) {
    throw {
      ...PASSWORD_ERRORS.VAULT_FULL,
      available,
    };
  }
}
