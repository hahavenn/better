import { eq } from "drizzle-orm";

import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

/**
 * Touch workspace by id - set `updatedAt` to the given value
 *
 * @description
 * Used for cascading `updatedAt` updates up the hierarchy (note or note value
 * mutations) within the same transaction as the triggering operation
 *
 * @param tx - transaction to run the update in
 * @param id - id of workspace to touch
 * @param updatedAt - value to set as `updatedAt`
 */
export default async function (
  tx: Transaction,
  id: DbWorkspace["id"],
  updatedAt: DbWorkspace["updatedAt"],
): Promise<void> {
  await tx
    .update(workspacesTable)
    .set({
      updatedAt,
    })
    .where(eq(workspacesTable.id, id));
}
