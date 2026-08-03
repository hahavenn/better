import { ofetch } from "ofetch";

/**
 * Send request to reset all databases for correct testing process
 *
 * @param tables tables to clear. If not provided - clears all default tables that defined in this helper
 */
export default async function resetDb(
  tables: string[] = [
    "users",
    "workspaces",
  ],
) {
  await ofetch("/api/dev/db/reset", {
    baseURL: "http://localhost:3000",
    body: {
      tables,
    },
    method: "POST",
  });
}
