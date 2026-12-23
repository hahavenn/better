import type { PasswordVaultInitialProtection } from "~~/shared/types/spaces/values/passwords/index.js";

import create from "../__create.js";
import base from "./__createBaseData.js";

/**
 * Persist a single password fixture.
 *
 * @param cookie - Owner session
 * @param userId - Owner ID
 * @param values - Optional master protection
 * @return Created space ID
 */
export default async function (
  cookie: string,
  userId: string,
  values?: PasswordVaultInitialProtection,
) {
  const result = await create(
    [
      base(userId, values),
    ],
    cookie,
  );
  const id = result.data.success[0]?.id;
  if (!id) {
    throw new Error(
      result.data.failed[0]?.reason ?? "Password space not created",
    );
  }

  return id;
}
