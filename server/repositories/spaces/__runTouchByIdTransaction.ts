import { eq } from "drizzle-orm";

import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { Transaction } from "~~/server/types/transaction.js";

import { spacesTable } from "~~/server/db/schemas/spaces.js";

/**
 * Touch space by id - set `updatedAt` to the given value
 *
 * @description
 * Used for cascading `updatedAt` updates up the hierarchy (note or note value
 * mutations) within the same transaction as the triggering operation
 *
 * @param tx - transaction to run the update in
 * @param id - id of space to touch
 * @param updatedAt - value to set as `updatedAt`
 */
export default async function (
  tx: Transaction,
  id: DbSpace["id"],
  updatedAt: DbSpace["updatedAt"],
): Promise<void> {
  await tx
    .update(spacesTable)
    .set({
      updatedAt,
    })
    .where(eq(spacesTable.id, id));
}
