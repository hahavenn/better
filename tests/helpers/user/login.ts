import customFetch from "../api/customFetch";

import USER_ENDPOINTS from "../../../shared/constants/endpoints/user";

import type { AuthLoginResponse } from "../../../shared/types/api_response/auth/login";

/**
 * Login user for testing purposes
 * @param user to login
 */
export default async function loginUser(user: {
  login: string;
  password: string;
}) {
  return await customFetch<AuthLoginResponse>(
    USER_ENDPOINTS.AUTH.LOGIN, 
    { body: user, method: "POST" }
  )
}
