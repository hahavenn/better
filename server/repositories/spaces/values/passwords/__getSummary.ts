import { eq } from "drizzle-orm";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { PasswordVaultSummary } from "~~/shared/types/spaces/values/passwords/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { passwordEntriesTable as entries } from "~~/server/db/schemas/passwordEntries.js";
import { passwordVaultsTable as vaults } from "~~/server/db/schemas/passwordVaults.js";

import db from "~~/server/db/index.js";

/**
 * Read committed entry counts and revisions without opening the vault.
 *
 * @param id - Space ID checked by the common space handler
 * @return Metadata for the locked view or a safe repository error
 */
export default async function (
  id: string,
): RepositoryResult<PasswordVaultSummary> {
  try {
    const [data] = await db
      .select({
        mode: vaults.mode,
        contentRevision: vaults.contentRevision,
        wrappingRevision: vaults.wrappingRevision,
        generation: vaults.generation,
        count: db.$count(entries, eq(entries.spaceId, vaults.spaceId)),
      })
      .from(vaults)
      .where(eq(vaults.spaceId, id));

    if (data) {
      return {
        data,
      };
    }
  } catch {
    /* Return only the safe application error. */
  }

  return {
    error: CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Vault unavailable",
    }),
  };
}
