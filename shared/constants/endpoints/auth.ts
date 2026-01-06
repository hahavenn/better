import { API_PREFIX } from "./_";

const AUTH_ENDPOINTS = {
  LOGIN: `/${API_PREFIX}/auth/login`,
  REGISTER: `/${API_PREFIX}/auth/register`,
  
  REFRESH: `/${API_PREFIX}/auth/refresh`,
} as const;
export default AUTH_ENDPOINTS;