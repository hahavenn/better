import { logger } from "#imports";

import PasswordsRepository from "~~/server/repositories/spaces/values/passwords/index.js";

/**
 * Run one cleanup pass and let the next scheduled pass retry on failure.
 *
 * @description
 * Keep database errors and receipt contents out of the application log.
 */
export default async function () {
  try {
    await PasswordsRepository.collect();
  } catch {
    logger("Password operation cleanup deferred");
  }
}
