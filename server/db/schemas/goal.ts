import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { usersTable } from "./users";

// #region goal
export const goalsTable = sqliteTable("goals", {
  /**
   * Description of user goal
   */
  description: text(),

  /**
   * Unique uuid identifier of user goal
   */
  id: text().unique().notNull(),

  /**
   * Name of user goal
   */
  name: text().notNull(),
  /**
   * User identifier, that owns goal
   *
   * @see `server/db/schemas/user.ts`
   */
  user: text()
    .references(() => usersTable.username)
    .notNull(),
});
// #endregion goal

// #region step
export const stepsTable = sqliteTable("steps_table", {
  /**
   * Complete state of step
   */
  complete: integer({
    mode: "boolean",
  }).notNull(),

  /**
   * Description of user step
   */
  description: text(),

  /**
   * Foreign identifier of relative goal
   */
  goalId: text()
    .references(() => goalsTable.id)
    .notNull(),
  /**
   * Unique uuid identifier of goal's step
   */
  id: text().unique().notNull(),

  /**
   * Name of user step
   */
  name: text().notNull(),
});
// #endregion step

// #region subStep
export const subStepsTable = sqliteTable("sub_steps_table", {
  /**
   * Complete state of sub-step
   */
  complete: integer({
    mode: "boolean",
  }).notNull(),

  /**
   * Description of user sub-step
   */
  description: text(),
  /**
   * Unique uuid identifier of steps's sub-step
   */
  id: text().unique().notNull(),

  /**
   * Name of user sub-step
   */
  name: text().notNull(),

  /**
   * Foreign identifier of relative step
   */
  stepId: text()
    .references(() => stepsTable.id)
    .notNull(),
});
// #endregion subStep
