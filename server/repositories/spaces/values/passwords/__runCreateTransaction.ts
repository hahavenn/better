import type { Transaction } from "~~/server/types/transaction.js";

import { passwordVaultsTable } from "~~/server/db/schemas/passwordVaults.js";

/**
 * Insert the vault in the same transaction as its parent space.
 *
 * @param tx - Active creation transaction
 * @param data - Initial key envelope and vault identity
 */
export default async function (
  tx: Transaction,
  data: typeof passwordVaultsTable.$inferInsert,
) {
  await tx.insert(passwordVaultsTable).values(data);
}
