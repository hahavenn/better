import type { DbUserProfile } from "~~/server/types/userProfile.js";
import type { UserProfile } from "~~/shared/types/profile.js";

import { DEFAULT_PROFILE } from "~~/shared/constants/profile.js";

import hasEntryValue from "~~/shared/helpers/profile/hasEntryValue.js";

/**
 * Select the public profile DTO without exposing persistence metadata.
 *
 * @description
 * Omit legacy entries whose values are empty or contain only whitespace.
 *
 * @param row - Persisted profile or an account without a profile row
 * @return Complete profile with stable keys and empty defaults
 */
export default function (row: DbUserProfile | null): UserProfile {
  if (!row) {
    return structuredClone(DEFAULT_PROFILE);
  }
  return {
    about: row.about,
    avatar: row.avatar,
    birthDate: row.birthDate,
    emails: row.emails.filter(hasEntryValue),
    fullname: row.fullname,
    gender: row.gender,
    links: row.links.filter(hasEntryValue),
    phones: row.phones.filter(hasEntryValue),
  };
}
