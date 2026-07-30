import { API_PREFIX } from "./endpoints";

const usersApiPrefix = `/${API_PREFIX}/users`
export const USER_ENDPOINTS = {
  ME: `${usersApiPrefix}/me`,

  AUTH: {
    LOG_IN: `${usersApiPrefix}/auth/logIn`,
    REGISTER: `${usersApiPrefix}/auth/register`,
  }
} as const

export const MAX_USERNAME_LENGTH = 20

export const MAX_PASSWORD_LENGTH = 64