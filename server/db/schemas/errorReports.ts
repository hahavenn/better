import {
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import {
  MAX_ERROR_REPORT_DESCRIPTION_LENGTH,
  REPORT_STATUSES,
  REPORT_TYPES,
} from "../../../shared/constants/errorReports.js";

import timestamp from "../customTypes/timestamp.js";

/**
 * Anonymous feedback retained with diagnostics until administrator deletion.
 *
 * @description
 * Deleting the parent cascades to private attachment metadata. The service
 * reclaims original files after the database operation succeeds.
 */
export const errorReportsTable = pgTable(
  "error_reports",
  {
    /**
     * Error report unique identifier in UUID v4 format
     */
    id: uuid().primaryKey(),

    /**
     * Submitted problem description or improvement suggestion.
     */
    description: varchar({
      length: MAX_ERROR_REPORT_DESCRIPTION_LENGTH,
    }).notNull(),
    /**
     * Sanitized application route from which the report was submitted
     */
    route: text().notNull(),
    /**
     * Feedback category, defaulting to error for older clients.
     *
     * @description
     * The application accepts error or suggestion. PostgreSQL stores text.
     */
    type: text({
      enum: REPORT_TYPES,
    })
      .notNull()
      .default("error"),
    /**
     * JSON-stringified array of validated action-log entries
     */
    value: text().notNull(),

    /**
     * Browser device-pixel ratio reported at submission time
     */
    devicePixelRatio: doublePrecision().notNull(),
    /**
     * Browser screen height in CSS pixels
     */
    screenHeight: integer().notNull(),
    /**
     * Browser screen width in CSS pixels
     */
    screenWidth: integer().notNull(),
    /**
     * Workflow state, initially new for both submission categories.
     *
     * @description
     * Application validation permits new, inProgress, resolved and rejected.
     * PostgreSQL supplies the default and stores the selected text.
     */
    status: text({
      enum: REPORT_STATUSES,
    })
      .notNull()
      .default("new"),

    /**
     * Server receipt time in UTC with millisecond precision.
     */
    createdAt: timestamp().notNull(),
  },
  (table) => [
    index("error_reports_created_idx").on(table.createdAt, table.id),
  ],
);
