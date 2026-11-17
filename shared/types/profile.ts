import type z from "zod";

import type ProfileEntrySchema from "~~/shared/schemas/users/profile/entry.js";
import type UserProfileSchema from "~~/shared/schemas/users/profile/profile.js";

export type ProfileEntry = z.output<typeof ProfileEntrySchema>;
export type UserProfile = z.output<typeof UserProfileSchema>;
