import { and, desc, eq } from "drizzle-orm";

import type { AdminInput } from "~~/shared/types/admin.js";

import { ADMIN_PAGE_SIZE } from "~~/shared/constants/admin.js";

import adminResult from "~~/server/utils/adminResult.js";

import { errorReportsTable as reports } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

/**
 * List a bounded page of feedback without private diagnostics.
 *
 * @param input - One-based page and optional category and status filters
 * @return Newest matching summaries and the next-page indicator
 */
export default function (input: AdminInput<"reports">) {
  return adminResult(async () => {
    const items = await db
      .select({
        id: reports.id,
        description: reports.description,
        type: reports.type,
        status: reports.status,
        createdAt: reports.createdAt,
      })
      .from(reports)
      .where(
        and(
          input.status ? eq(reports.status, input.status) : undefined,
          input.type ? eq(reports.type, input.type) : undefined,
        ),
      )
      .orderBy(desc(reports.createdAt), desc(reports.id))
      .limit(ADMIN_PAGE_SIZE + 1)
      .offset((input.page - 1) * ADMIN_PAGE_SIZE);
    return {
      items: items.slice(0, ADMIN_PAGE_SIZE),
      hasMore: items.length > ADMIN_PAGE_SIZE,
    };
  });
}
