import z from "zod";

import {
  MAX_PROFILE_ABOUT_LENGTH,
  MAX_PROFILE_ENTRIES,
  MAX_PROFILE_FULLNAME_LENGTH,
} from "~~/shared/constants/profile.js";

import hasEntryValue from "~~/shared/helpers/profile/hasEntryValue.js";

import UserAvatarSchema from "./avatar.js";
import ProfileEntrySchema from "./entry.js";

const UserProfileSchema = z.strictObject({
  about: z
    .string()
    .trim()
    .max(MAX_PROFILE_ABOUT_LENGTH)
    .nullable()
    .transform((value) => value || null),
  avatar: UserAvatarSchema.nullable(),
  birthDate: z.iso
    .date()
    .refine(
      (value) =>
        value >= "0001-01-01" && value <= new Date().toISOString().slice(0, 10),
      "Birth date must be an AD calendar date not in the future",
    )
    .nullable(),
  emails: z
    .array(ProfileEntrySchema)
    .max(MAX_PROFILE_ENTRIES)
    .transform((entries) => entries.filter(hasEntryValue)),
  fullname: z
    .string()
    .trim()
    .max(MAX_PROFILE_FULLNAME_LENGTH)
    .nullable()
    .transform((value) => value || null),
  gender: z
    .enum([
      "male",
      "female",
    ])
    .nullable(),
  links: z
    .array(ProfileEntrySchema)
    .max(MAX_PROFILE_ENTRIES)
    .transform((entries) => entries.filter(hasEntryValue)),
  phones: z
    .array(ProfileEntrySchema)
    .max(MAX_PROFILE_ENTRIES)
    .transform((entries) => entries.filter(hasEntryValue)),
});
export default UserProfileSchema;
