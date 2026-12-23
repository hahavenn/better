import { timingSafeEqual } from "node:crypto";

import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";

import getKeyFingerprint from "./__getKeyFingerprint.js";

/**
 * Verify the candidate data key against the stored fingerprint.
 *
 * @param key - Candidate buffer cleared on rejection
 * @param expected - Stored Base64 fingerprint
 * @return The verified buffer, now owned by the caller
 */
export default function (key: Buffer, expected: string) {
  const hash = Buffer.from(expected, "base64");

  if (
    key.length !== 32 ||
    hash.length !== 32 ||
    !timingSafeEqual(getKeyFingerprint(key), hash)
  ) {
    key.fill(0);
    throw PASSWORD_ERRORS.INVALID_ACCESS;
  }

  return key;
}
