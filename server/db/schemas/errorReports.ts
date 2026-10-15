import {
  doublePrecision,
  integer,
  pgTable,
  text,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { MAX_ERROR_REPORT_DESCRIPTION_LENGTH } from "../../../shared/constants/errorReports.js";

import timestamp from "../customTypes/timestamp.js";

export const errorReportsTable = pgTable("error_reports", {
  /**
   * Error report unique identifier in UUID v4 format
   */
  id: uuid().primaryKey(),

  /**
   * User-provided explanation of the problem
   */
  description: varchar({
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
   * Time when the server received the report in ISO format
   */
  createdAt: timestamp().notNull(),
});
