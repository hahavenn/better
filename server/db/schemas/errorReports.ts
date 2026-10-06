import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { MAX_ERROR_REPORT_DESCRIPTION_LENGTH } from "../../../shared/constants/errorReports.js";

export const errorReportsTable = sqliteTable("error_reports", {
  /**
   * Error report unique identifier in UUID v4 format
   */
  id: text().primaryKey().unique(),

  /**
   * User-provided explanation of the problem
   */
  description: text({
    length: MAX_ERROR_REPORT_DESCRIPTION_LENGTH,
  }).notNull(),
  /**
   * Sanitized application route from which the report was submitted
   */
  route: text().notNull(),
  /**
   * JSON-stringified array of validated action-log entries
   */
  value: text().notNull(),

  /**
   * Browser device-pixel ratio reported at submission time
   */
  devicePixelRatio: real().notNull(),
  /**
   * Browser screen height in CSS pixels
   */
  screenHeight: integer().notNull(),
  /**
   * Browser screen width in CSS pixels
   */
  screenWidth: integer().notNull(),

  /**
   * Time when the server received the report in ISO format
   */
  createdAt: text().notNull(),
});
