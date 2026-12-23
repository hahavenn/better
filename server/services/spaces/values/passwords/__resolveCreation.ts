import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

import PasswordsRepository from "~~/server/repositories/spaces/values/passwords/index.js";

/**
 * Recover a lost creation response for its authenticated owner.
 *
 * @param owner - Authenticated user ID
 * @param cryptoContextId - Encryption context of the original request
 * @return Matching space ID or a safe lookup failure
 */
export default async function (owner: string, cryptoContextId: string) {
  const result = await PasswordsRepository.resolve(owner, cryptoContextId);

  if ("error" in result) {
    return result;
  }

  if (!result.data) {
    return {
      error: PASSWORD_ERRORS.SPACE_NOT_FOUND,
    };
  }

  return {
    data: result.data,
  };
}
