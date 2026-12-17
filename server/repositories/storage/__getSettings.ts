import { STORAGE_DEFAULTS } from "~~/shared/constants/storage.js";

import { storageSettingsTable } from "~~/server/db/schemas/storageSettings.js";

import db from "~~/server/db/index.js";

import query from "./__query.js";

/**
 * Read the persisted policy, falling back to revision-zero defaults.
 *
 * @return Authoritative policy for this operation
 */
export default async function () {
  const [row] = await query(
    async () => await db.select().from(storageSettingsTable).limit(1),
  );
  if (!row) {
    return {
      ...STORAGE_DEFAULTS,
      revision: 0,
    };
  }
  const { id: _id, ...settings } = row;
  return settings;
}
