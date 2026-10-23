import { index, pgTable, text, uuid, varchar } from "drizzle-orm/pg-core";

import {
  MAX_SPACE_DESCRIPTION,
  MAX_SPACE_NAME,
} from "../../../shared/constants/spaces/index.js";
import { SPACE_TYPES_TUPLE } from "../../../shared/constants/spaces/types.js";

import timestamp from "../customTypes/timestamp.js";
import { usersTable } from "./users.js";

//#region spacesTable
export const spacesTable = pgTable(
  "spaces",
  {
    /**
     * Space unique identifier in uuid v4 format
     */
    id: uuid().primaryKey(),

    /**
     * Space type. By space type we reference
     * tables, that contains entities for spaces.
     *
     * Types and referenced tables:
     * - `notes` -> `server/db/schemas/notes.ts`
     */
    type: text({
      enum: SPACE_TYPES_TUPLE,
    }).notNull(),
    /**
     * Name of space. Can be null (unnamed space)
     */
    name: varchar({
      length: MAX_SPACE_NAME,
    }),
    /**
     * Description of space. Can be null
     */
    description: varchar({
      length: MAX_SPACE_DESCRIPTION,
    }),

    /**
     * User that owns space
     */
    userId: uuid()
      .references(() => usersTable.id, {
        onDelete: "cascade",
      })
      .notNull(),

    /**
     * When space was created.
     *
     * Format -> `new Date().toISOString()`
     */
    createdAt: timestamp().notNull(),
    /**
     * When space was updated.
     * When creating space - same as `createdAt`
     *
     * Format -> `new Date().toISOString()`
     */
    updatedAt: timestamp().notNull(),
  },
  (table) => [
    index("userId").on(table.userId),
  ],
);
//#endregion spacesTable
