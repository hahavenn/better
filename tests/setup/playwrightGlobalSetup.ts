import DbHelper from "../helpers/db/index.js";

/**
 * Resets the shared Playwright database before all projects start.
 */
export default async function () {
  await DbHelper.reset();
}
