import z from "zod";

import { MAX_PROFILE_LABEL_LENGTH } from "~~/shared/constants/profile.js";

const ProfileEntrySchema = z.strictObject({
  label: z
    .string()
    .trim()
    .max(MAX_PROFILE_LABEL_LENGTH)
    .nullable()
    .transform((value) => value || null),
  value: z.string().trim(),
});
export default ProfileEntrySchema;
