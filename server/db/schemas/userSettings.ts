import { sql } from "drizzle-orm";
import { boolean, pgTable, text, uuid } from "drizzle-orm/pg-core";

import type { SpaceType } from "../../../shared/types/spaces/core.js";
import type { ThemePalette } from "../../../shared/types/users.js";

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
   * Whether informational toast notifications are shown
   */
  infoToastsEnabled: boolean().default(true).notNull(),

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
   * Automatically expand uploads when files are added or successfully published.
   *
   * @description
   * Enabled by default for both new and existing accounts. Manual panel
   * controls remain available when automatic expansion is disabled.
   */
  uploadsAutoExpandEnabled: boolean().default(true).notNull(),
});
