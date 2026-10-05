import ApiHelper from "../api/index.js";

/**
 * Send request to reset the database for correct testing process
 *
 * All database tables are cleared
 */
export default async function () {
  await ApiHelper.fetch("/api/dev/db/reset", {
    method: "POST",
  });
}
