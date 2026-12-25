import adminResult from "~~/server/utils/adminResult.js";

import { errorReportSettingsTable as settings } from "~~/server/db/schemas/errorReportSettings.js";

import db from "~~/server/db/index.js";

/**
 * Read the feedback default without exposing any submitted diagnostics.
 *
 * @param fallback - Deployment default used until the first save
 * @return Effective site-wide setting or a safe persistence error
 */
export default function (fallback: boolean) {
  return adminResult(async () => {
    const [row] = await db
      .select({
        enabled: settings.enabled,
      })
      .from(settings)
      .limit(1);
    return (
      row ?? {
        enabled: fallback,
      }
    );
  });
}
