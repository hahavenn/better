import { eq } from "drizzle-orm";

import type { StorageSettings } from "~~/shared/types/storage.js";

import { storageSettingsTable } from "~~/server/db/schemas/storageSettings.js";

import db from "~~/server/db/index.js";

import query from "./__query.js";

/**
 * Compare and replace the complete policy in one database statement.
 *
 * @param settings - New values and expected revision
 * @return Whether this caller replaced its expected version
 */
export default async function (settings: StorageSettings) {
  const values = {
    ...settings,
    revision: settings.revision + 1,
  };
  const rows = await query(async () =>
    settings.revision === 0
      ? await db
          .insert(storageSettingsTable)
          .values(values)
          .onConflictDoNothing()
          .returning({
            id: storageSettingsTable.id,
          })
      : await db
          .update(storageSettingsTable)
          .set(values)
          .where(eq(storageSettingsTable.revision, settings.revision))
          .returning({
            id: storageSettingsTable.id,
          }),
  );
  return rows.length === 1;
}
