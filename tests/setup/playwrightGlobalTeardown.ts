import DbHelper from "../helpers/db/index.js";

/**
 * Resets the shared Playwright database after all projects finish.
 */
export default async function () {
  await DbHelper.reset();
}
