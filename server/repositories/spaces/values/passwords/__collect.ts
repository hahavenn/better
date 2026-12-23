import { lt, sql } from "drizzle-orm";

import { passwordOperationsTable as ops } from "~~/server/db/schemas/passwordOperations.js";

import db from "~~/server/db/index.js";

/**
 * Delete up to 100 expired receipts, skipping locked operations.
 *
 * @description
 * The foreign key removes any uncommitted rows with their receipt. Concurrent
 * cleanup passes can work on different operations.
 */
export default async function () {
  await db.transaction(async (tx) => {
    const expired = await tx
      .select({
        id: ops.operationId,
        spaceId: ops.spaceId,
      })
      .from(ops)
      .where(lt(ops.expiresAt, new Date().toISOString()))
      .limit(100)
      .for("update", {
        skipLocked: true,
      });
    if (expired.length > 0) {
      await tx.delete(ops).where(
        sql`(${ops.spaceId},${ops.operationId}) in (${sql.join(
          expired.map((row) => sql`(${row.spaceId}::uuid,${row.id}::uuid)`),
          sql`,`,
        )})`,
      );
    }
  });
}
