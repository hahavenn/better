import { sql } from "drizzle-orm";
import { bigint, check, integer, pgTable } from "drizzle-orm/pg-core";

/**
 * Persist the singleton administrative file capacity policy.
 *
 * @description
 * Missing rows use shared defaults at revision zero. A compare-and-swap update
 * replaces the complete policy and increments its revision without data loss.
 */
export const storageSettingsTable = pgTable(
  "storageSettings",
  {
    /**
     * Identify the sole policy row; always one.
     */
    id: integer().primaryKey().default(1),

    /**
     * Maximum bytes in a newly accepted file; existing reservations retain size.
     */
    maxFileBytes: bigint({
      mode: "number",
    }).notNull(),
    /**
     * Maximum combined bytes in private storage and outstanding reservations.
     */
    maxStorageBytes: bigint({
      mode: "number",
    }).notNull(),
    /**
     * Minimum available filesystem bytes that user uploads must leave free.
     */
    reserveBytes: bigint({
      mode: "number",
    }).notNull(),

    /**
     * Monotonic policy version used to reject stale administrative forms.
     */
    revision: bigint({
      mode: "number",
    }).notNull(),
  },
  (table) => [
    check("storage_settings_singleton", sql`${table.id} = 1`),
    check(
      "storage_settings_file_positive",
      sql`${table.maxFileBytes} > 0 AND ${table.maxFileBytes} <= ${table.maxStorageBytes}`,
    ),
    check("storage_settings_quota_positive", sql`${table.maxStorageBytes} > 0`),
    check(
      "storage_settings_reserve_nonnegative",
      sql`${table.reserveBytes} >= 0`,
    ),
    check("storage_settings_revision_positive", sql`${table.revision} > 0`),
  ],
);
