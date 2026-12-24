import { index, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";

import {
  MAX_SPACE_DESCRIPTION,
  MAX_SPACE_NAME,
} from "../../../shared/constants/spaces/index.js";
import { SPACE_TYPES_TUPLE } from "../../../shared/constants/spaces/types.js";

import timestamp from "../customTypes/timestamp.js";
import { usersTable } from "./users.js";

//#region spacesTable
/**
 * Store the common identity and metadata of every user space.
 *
 * @description
 * The application creates a space and its type-specific data in one
 * transaction. Deleting the owner cascades to the space and its dependent
 * records.
 */
export const spacesTable = pgTable(
  "spaces",
  {
    /**
     * Server-assigned UUID v4 shared with the space's dependent records.
     */
    id: uuid().primaryKey(),

    /**
     * Select the adapters that own this space's data.
     *
     * @description
     * The application accepts `notes` and `passwords`. Their data lives in the
     * notes and password vault tables respectively. The database stores the
     * discriminator as text.
     */
    type: text({
      enum: SPACE_TYPES_TUPLE,
    }).notNull(),
    /**
     * Optional display name. Null represents an unnamed space.
     */
    name: varchar({
      length: MAX_SPACE_NAME,
    }),
    /**
     * Optional space description. Null means no description was supplied.
     */
    description: varchar({
      length: MAX_SPACE_DESCRIPTION,
    }),

    /**
     * UTC time of the latest archive action, null for active spaces.
     */
    archivedAt: timestamp(),

    /**
     * Owner of the space. Deleting the user cascades to this space.
     */
    userId: uuid()
      .references(() => usersTable.id, {
        onDelete: "cascade",
      })
      .notNull(),

    /**
     * Creation time in UTC with millisecond precision.
     */
    createdAt: timestamp().notNull(),
    /**
     * Last modification time in UTC with millisecond precision.
     *
     * @description
     * The service initializes it to `createdAt` and updates it when space
     * metadata or content changes.
     */
    updatedAt: timestamp().notNull(),
  },
  (table) => [
    index("userId").on(table.userId),
  ],
);
//#endregion spacesTable
