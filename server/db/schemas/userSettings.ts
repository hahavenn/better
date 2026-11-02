import { sql } from "drizzle-orm";
import { boolean, pgTable, text, uuid } from "drizzle-orm/pg-core";

import type { SpaceType } from "../../../shared/types/spaces/core.js";

import { usersTable } from "./users.js";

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
});
