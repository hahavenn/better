import { sql } from "drizzle-orm";
import { bigint, check, index, pgTable, text, uuid } from "drizzle-orm/pg-core";

import timestamp from "../customTypes/timestamp.js";
import { errorReportsTable } from "./errorReports.js";

export const errorReportAttachmentsTable = pgTable(
  "error_report_attachments",
  {
    /**
     * Generated original UUID used as its private filename.
     */
    id: uuid().primaryKey(),

    /**
     * Original content type retained as metadata, never trusted for execution.
     */
    mime: text().notNull(),
    /**
     * Original display name, never a filesystem path.
     */
    name: text().notNull(),
    /**
     * Complete original length in bytes.
     */
    size: bigint({
      mode: "number",
    }).notNull(),

    /**
     * Parent report; attachment metadata has no independent lifecycle.
     */
    reportId: uuid()
      .notNull()
      .references(() => errorReportsTable.id, {
        onDelete: "cascade",
      }),

    /**
     * Publication time shared with the parent report.
     */
    createdAt: timestamp().notNull(),
  },
  (table) => [
    index("error_report_attachments_report_idx").on(table.reportId),
    check("error_report_attachments_size_nonnegative", sql`${table.size} >= 0`),
  ],
);
