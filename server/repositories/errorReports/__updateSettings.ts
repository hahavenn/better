import type { AdminInput } from "~~/shared/types/admin.js";

import adminResult from "~~/server/utils/adminResult.js";

import { errorReportSettingsTable as settings } from "~~/server/db/schemas/errorReportSettings.js";

import db from "~~/server/db/index.js";

/**
 * Persist an explicit value so retrying the same request is idempotent.
 *
 * @param input - Validated feedback default
 * @return Saved setting or a safe persistence error
 */
export default function (input: AdminInput<"reportSettings">) {
  return adminResult(async () => {
    await db.insert(settings).values(input).onConflictDoUpdate({
      target: settings.id,
      set: input,
    });
    return input;
  });
}
