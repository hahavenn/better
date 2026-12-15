import type z from "zod";

import type UserCredentialsSchema from "../schemas/users/credentials.js";
import type DateTimePreferencesSchema from "../schemas/users/dateTimePreferences.js";
import type UserSettingsSchema from "../schemas/users/settings.js";
import type UserSettingsUpdateSchema from "../schemas/users/settingsUpdate.js";
import type ThemePaletteSchema from "../schemas/users/themePalette.js";
import type UserUpdatePasswordSchema from "../schemas/users/updatePassword.js";
import type UserUpdateUsernameSchema from "../schemas/users/updateUsername.js";
import type UserVerifyPasswordSchema from "../schemas/users/verifyPassword.js";

export type UserCredentials = z.infer<typeof UserCredentialsSchema>;
export type UserPasswordUpdate = z.infer<typeof UserUpdatePasswordSchema>;
export type UserPasswordVerification = z.infer<typeof UserVerifyPasswordSchema>;
export type UserSettings = z.output<typeof UserSettingsSchema>;
export type UserSettingsUpdate = z.output<typeof UserSettingsUpdateSchema>;
export type ThemePalette = z.output<typeof ThemePaletteSchema>;
export type UserUsernameUpdate = z.infer<typeof UserUpdateUsernameSchema>;

export type UserCredentialsValidationIssue = {
  code: "invalid_format" | "invalid_type" | "too_big" | "too_small" | "unknown";
  field: keyof UserCredentials | null;
  message: string;
};

export type UserCredentialsValidationResult =
  | {
      data: UserCredentials;
      error?: never;
    }
  | {
      data?: never;
      error: {
        issues: UserCredentialsValidationIssue[];
        message: string;
      };
    };

export type DateTimePreferences = z.output<typeof DateTimePreferencesSchema>;
export type DateFormat = DateTimePreferences["dateFormat"];
export type TimeFormat = DateTimePreferences["timeFormat"];
export type WeekStartsOn = DateTimePreferences["weekStartsOn"];
