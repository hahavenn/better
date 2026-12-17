import { pgTable, text, uuid } from "drizzle-orm/pg-core";

/**
 * Store shared groups independently of their members.
 *
 * @description
 * System groups have fixed seeded UUIDs. Referencing memberships restrict
 * deletion; display names never determine authorization.
 */
export const groupsTable = pgTable("groups", {
  /**
   * Identify a group independently of its display name.
   *
   * @description New non-system groups receive a random UUID by default.
   */
  id: uuid().defaultRandom().primaryKey(),

  /**
   * Name the group for display.
   *
   * @description Required text; authorization refers only to the UUID.
   */
  name: text().notNull(),
});
