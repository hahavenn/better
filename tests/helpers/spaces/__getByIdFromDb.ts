import { eq, getTableColumns } from "drizzle-orm";

import type { DbSpaceWithBaseSettings } from "~~/server/types/spaces/index.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";

import { spaceBaseSettingsTable } from "~~/server/db/schemas/spaceBaseSettings.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Get space by id from database (with its base settings)
 *
 * @description
 * The base settings table is inner-joined: every space always has its
 * base settings row (created in the same transaction)
 *
 * @throws error if provided id is undefined
 * @throws error if no space found
 */
export default async function (
  id?: SpaceBase["id"],
): Promise<DbSpaceWithBaseSettings> {
  if (!id) {
    throw new Error("Space's id not provided");
  }

  const spacesDb = await db
    .select({
      ...getTableColumns(spacesTable),
      baseSettings: {
        deleteRequiresPassword: spaceBaseSettingsTable.deleteRequiresPassword,
        pinned: spaceBaseSettingsTable.pinned,
      },
    })
    .from(spacesTable)
    .innerJoin(
      spaceBaseSettingsTable,
      eq(spaceBaseSettingsTable.spaceId, spacesTable.id),
    )
    .where(eq(spacesTable.id, id));

  const space = spacesDb[0];
  if (!space) {
    throw new Error("Space not found");
  }

  return space;
}
