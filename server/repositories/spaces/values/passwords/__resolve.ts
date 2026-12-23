import { and, eq } from "drizzle-orm";

import { passwordVaultsTable as vaults } from "~~/server/db/schemas/passwordVaults.js";
import { spacesTable as spaces } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

import getPasswordFailure from "./__getPasswordFailure.js";

/**
 * Recover a creation result without disclosing another owner's vault.
 *
 * @param userId - Authenticated owner
 * @param context - Encryption context supplied on creation
 * @return Matching space ID, null for no match or a safe lookup failure
 */
export default async function (userId: string, context: string) {
  try {
    const [space] = await db
      .select({
        id: vaults.spaceId,
      })
      .from(vaults)
      .innerJoin(spaces, eq(vaults.spaceId, spaces.id))
      .where(
        and(eq(spaces.userId, userId), eq(vaults.cryptoContextId, context)),
      );

    return {
      data: space ?? null,
    };
  } catch (error) {
    return getPasswordFailure(error);
  }
}
