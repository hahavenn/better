import { API_PREFIX } from "./_";

const prefix = `/${API_PREFIX}/user`

const USER_ENDPOINTS = {
  ME: `${prefix}/me`,

  AUTH: {
    LOGIN: `${prefix}/auth/login`,
    REGISTER: `${prefix}/auth/register`,
  }
} as const
export default USER_ENDPOINTS