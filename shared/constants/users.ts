import type { SpaceType } from "~~/shared/types/spaces/core.js";
import type { UserSettings } from "~~/shared/types/users.js";

import { API_PREFIX } from "./endpoints";

const usersApiPrefix = `/${API_PREFIX}/users`;
export const USERS_ENDPOINTS = {
  AUTH: {
    LOG_IN: `${usersApiPrefix}/auth/log-in`,
    REGISTER: `${usersApiPrefix}/auth/register`,
  },

  ME: {
    AVATAR: `${usersApiPrefix}/me/avatar`,
    AVATAR_CONTENT: (id: string) => `${usersApiPrefix}/me/avatar/${id}`,
    DELETE: `${usersApiPrefix}/me`,
    PROFILE: `${usersApiPrefix}/me/profile`,
    PASSWORD: `${usersApiPrefix}/me/password`,
    SETTINGS: `${usersApiPrefix}/me/settings`,
    USERNAME: `${usersApiPrefix}/me/username`,
    VERIFY_PASSWORD: `${usersApiPrefix}/me/verify-password`,
  },
} as const;

export const MAX_USERNAME_LENGTH = 40;

export const MAX_PASSWORD_LENGTH = 64;

export const SESSION_ENDED_COOKIE = "better-session-ended";

export const DEFAULT_USER_SETTINGS = {
  acknowledgedSpaceCreationTutorial: false,
  acknowledgedSpaceTutorials: [] as SpaceType[],
  animationsDisabled: false,
  dateFormat: "locale",
  infoToastsEnabled: true,
  relativeDatesEnabled: true,
  successToastsEnabled: true,
  themePalette: "neutral",
  timeFormat: "locale",
  timeSecondsEnabled: false,
  timeZone: null,
  uploadsAutoExpandEnabled: true,
  weekStartsOn: "locale",
} as const satisfies UserSettings;
