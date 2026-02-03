import { ofetch } from "ofetch";

/**
 * Send request to reset all databases for correct testing process
 */
export default async function resetDb() {
  await ofetch("/api/dev/db/reset", { baseURL: "http://localhost:3000" })
}
