import type z from "zod";

import type UserAvatarSchema from "~~/shared/schemas/users/profile/avatar.js";
import type ProfileEntrySchema from "~~/shared/schemas/users/profile/entry.js";
import type UserProfileSchema from "~~/shared/schemas/users/profile/profile.js";
import type UserProfileUpdateSchema from "~~/shared/schemas/users/profile/update.js";

export type ProfileEntry = z.output<typeof ProfileEntrySchema>;
export type UserProfile = z.output<typeof UserProfileSchema>;

export type UserAvatar = z.output<typeof UserAvatarSchema>;
export type UserProfileUpdate = z.output<typeof UserProfileUpdateSchema>;
export type UserProfileRequest = {
  profile: UserProfileUpdate;
  avatar: File | null;
};
