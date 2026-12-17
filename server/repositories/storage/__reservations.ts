import { inArray, isNull, or } from "drizzle-orm";

import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

import query from "./__query.js";

/**
 * Read durable unfinished reservations, including expired rows awaiting cleanup.
 *
 * @param ids - Additional identities included to recognize completed retries
 * @return Original identities and their full promised byte lengths
 */
export default async function (ids: string[] = []) {
  return await query(
    async () =>
      await db
        .select({
          id: fileUploadsTable.id,
          size: fileUploadsTable.size,
          userId: fileUploadsTable.userId,
          fileId: fileUploadsTable.fileId,
        })
        .from(fileUploadsTable)
        .where(
          ids.length > 0
            ? or(
                isNull(fileUploadsTable.fileId),
                inArray(fileUploadsTable.id, ids),
              )
            : isNull(fileUploadsTable.fileId),
        ),
  );
}
