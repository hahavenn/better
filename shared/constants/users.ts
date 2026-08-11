import { API_PREFIX } from "./endpoints";

const usersApiPrefix = `/${API_PREFIX}/users`;
export const USERS_ENDPOINTS = {
  AUTH: {
    LOG_IN: `${usersApiPrefix}/auth/log-in`,
    REGISTER: `${usersApiPrefix}/auth/register`,
  },

  ME: `${usersApiPrefix}/me`,
} as const;

export const MAX_USERNAME_LENGTH = 30;

export const MAX_PASSWORD_LENGTH = 64;
