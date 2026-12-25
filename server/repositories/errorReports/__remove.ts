import { eq } from "drizzle-orm";

import type { AdminInput } from "~~/shared/types/admin.js";

import adminResult from "~~/server/utils/adminResult.js";

import { errorReportsTable as reports } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

/**
 * Delete feedback and cascade attachment metadata idempotently.
 *
 * @param input - UUID of the report whose deletion was confirmed
 * @return Success even if the parent was already absent
 */
export default function (input: Pick<AdminInput<"remove">, "id">) {
  return adminResult(async () => {
    await db.delete(reports).where(eq(reports.id, input.id));
    return {
      deleted: true,
    };
  });
}
