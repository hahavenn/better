import { and, eq } from "drizzle-orm";

import type { AdminInput } from "~~/shared/types/admin.js";

import adminResult from "~~/server/utils/adminResult.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { errorReportsTable as reports } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

/**
 * Replace the expected state without overwriting concurrent changes.
 *
 * @param input - Report UUID, expected status and replacement status
 * @return Saved state or a conflict for a stale or deleted report
 */
export default function (input: AdminInput<"change">) {
  return adminResult(async () => {
    const [updated] = await db
      .update(reports)
      .set({
        status: input.status,
      })
      .where(and(eq(reports.id, input.id), eq(reports.status, input.previous)))
      .returning({
        status: reports.status,
      });
    if (!updated) {
      throw CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "Report changed or deleted",
      });
    }
    return updated;
  });
}
