import { index, pgTable, primaryKey, uuid } from "drizzle-orm/pg-core";

import { groupsTable } from "./groups.js";
import { usersTable } from "./users.js";

/**
 * Associate users with any number of shared groups without duplicate links.
 *
 * @description
 * Memberships are removed with their user. A referenced group cannot be
 * deleted until its memberships have been explicitly removed.
 */
export const userGroupsTable = pgTable(
  "user_groups",
  {
    /**
     * Reference the group granting this membership.
     *
     * @description Required; deletion of a referenced group is restricted.
     */
    groupId: uuid()
      .notNull()
      .references(() => groupsTable.id, {
        onDelete: "restrict",
      }),
    /**
     * Reference the account owning this membership.
     *
     * @description Required; account deletion cascades to its memberships.
     */
    userId: uuid()
      .notNull()
      .references(() => usersTable.id, {
        onDelete: "cascade",
      }),
  },
  (table) => [
    primaryKey({
      columns: [
        table.userId,
        table.groupId,
      ],
    }),
    index("user_groups_groupId_idx").on(table.groupId),
  ],
);
