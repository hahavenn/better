import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable } from "drizzle-orm/pg-core";

/**
 * Store the site-wide feedback default independently of submitted reports.
 *
 * @description
 * The first administrative save creates the single row. Until then the
 * deployment configuration supplies the default.
 */
export const errorReportSettingsTable = pgTable(
  "error_report_settings",
  {
    /**
     * The singleton constraint limits the primary key to one.
     */
    id: integer().primaryKey().default(1),

    /**
     * Show the feedback control and collect recent actions by default.
     */
    enabled: boolean().notNull(),
  },
  (table) => [
    check("error_report_settings_singleton", sql`${table.id} = 1`),
  ],
);
