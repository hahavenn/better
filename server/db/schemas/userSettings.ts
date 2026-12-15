import { sql } from "drizzle-orm";
import { boolean, pgTable, text, uuid } from "drizzle-orm/pg-core";

import type { SpaceType } from "../../../shared/types/spaces/core.js";
import type {
  DateFormat,
  ThemePalette,
  TimeFormat,
  WeekStartsOn,
} from "../../../shared/types/users.js";

import { usersTable } from "./users.js";

/**
 * Application preferences owned by one user.
 *
 * @description
 * Created with the account and removed by its ownership cascade.
 */
export const userSettingsTable = pgTable("user_settings", {
  /**
   * User unique identifier in uuid v4 format.
   *
   * @description
   * Settings are created together with the user and removed with it
   * (ON DELETE CASCADE)
   */
  userId: uuid()
    .primaryKey()
    .references(() => usersTable.id, {
      onDelete: "cascade",
    }),

  /**
   * Whether the user acknowledged the space-creation tutorial offer.
   *
   * @description
   * Starts false. Accepting, declining or manually starting the tutorial sets
   * it to true; manual restart stays available independently of this flag.
   */
  acknowledgedSpaceCreationTutorial: boolean().default(false).notNull(),

  /**
   * Space types whose automatic tutorial offer was acknowledged
   */
  acknowledgedSpaceTutorials: text()
    .array()
    .$type<SpaceType[]>()
    .default(sql`'{}'::text[]`)
    .notNull(),

  /**
   * Whether visual animations and smooth scrolling are disabled
   */
  animationsDisabled: boolean().default(false).notNull(),

  /**
   * Preferred predefined calendar date format.
   *
   * @description
   * Locale follows the interface language. Application schemas validate the
   * predefined names; UTC timestamp and calendar-date storage are unchanged.
   */
  dateFormat: text().$type<DateFormat>().default("locale").notNull(),

  /**
   * Whether informational toast notifications are shown
   */
  infoToastsEnabled: boolean().default(true).notNull(),

  /**
   * Whether relative calendar-age labels accompany exact timestamps.
   *
   * @description
   * Enabled by default. Relative calendar days use the display timezone.
   */
  relativeDatesEnabled: boolean().default(true).notNull(),

  /**
   * Whether successful-operation toast notifications are shown
   */
  successToastsEnabled: boolean().default(true).notNull(),

  /**
   * Preferred thematic palette or the random selection mode.
   *
   * @description
   * Defaults to neutral, including existing accounts. Application validation
   * accepts registered palette names and random; the resolved random color is
   * never persisted here.
   */
  themePalette: text().$type<ThemePalette>().default("neutral").notNull(),

  /**
   * Preferred hour cycle or the interface language's default.
   *
   * @description
   * Application validation accepts locale, 24h and 12h.
   */
  timeFormat: text().$type<TimeFormat>().default("locale").notNull(),

  /**
   * Whether exact timestamp displays include seconds.
   *
   * @description
   * Disabled by default; this does not change stored timestamp precision.
   */
  timeSecondsEnabled: boolean().default(false).notNull(),

  /**
   * Named display timezone, or null to follow the device.
   *
   * @description
   * Application validation checks supported IANA names, including UTC. A null
   * value is resolved by the browser and never changes date-only values.
   */
  timeZone: text(),

  /**
   * Automatically expand uploads when files are added or successfully published.
   *
   * @description
   * Enabled by default for both new and existing accounts. Manual panel
   * controls remain available when automatic expansion is disabled.
   */
  uploadsAutoExpandEnabled: boolean().default(true).notNull(),

  /**
   * First weekday used by calendar grids and week-boundary navigation.
   *
   * @description
   * Defaults to locale, following the interface language. Application schemas
   * also accept monday and sunday independently of the language of day labels.
   */
  weekStartsOn: text().$type<WeekStartsOn>().default("locale").notNull(),
});
