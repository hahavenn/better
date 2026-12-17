import resetStorage from "~~/tests/helpers/files/__resetStorage.js";

import ApiHelper from "../api/index.js";

/**
 * Send request to reset the database for correct testing process
 *
 * Application data and dedicated test file storage are cleared; required system groups are restored.
 */
export default async function () {
  const response = await ApiHelper.fetch("/api/dev/db/reset", {
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(`Test database reset failed: ${response.status}`);
  }
  await resetStorage();
}
