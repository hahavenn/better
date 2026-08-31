import ApiHelper from "../api/index.js";

/**
 * Send request to reset all databases for correct testing process
 *
 * @param tables tables to clear. If not provided - clears all default tables that defined in this helper
 */
export default async function (
  tables: string[] = [
    "workspaces",
    "users",
  ],
) {
  await ApiHelper.fetch("/api/dev/db/reset", {
    body: JSON.stringify({
      tables,
    }),
    method: "POST",
  });
}
