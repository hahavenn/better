import { eq } from "drizzle-orm";

import type { SpaceBase } from "~~/shared/types/spaces/core.js";

import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Ensure that a space with the given id, name or description does NOT exist in the database
 */
export default async function (
  where:
    | {
        name: NonNullable<SpaceBase["name"]>;
      }
    | {
        description: NonNullable<SpaceBase["description"]>;
      }
    | {
        id: SpaceBase["id"];
      },
) {
  const equal =
    "id" in where
      ? eq(spacesTable.id, where.id)
      : "name" in where
        ? eq(spacesTable.name, where.name)
        : eq(spacesTable.description, where.description);

  const spacesDb = await db.select().from(spacesTable).where(equal);

  if (spacesDb.length > 0) {
    throw new Error("Space should not be created");
  }
}
