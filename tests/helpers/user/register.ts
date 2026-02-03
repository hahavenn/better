import customFetch from "../api/customFetch.js";

import USER_ENDPOINTS from "../../../shared/constants/endpoints/user.js";

import type { AuthRegisterResponse } from "../../../shared/types/api_response/auth/register.js";

/**
 * Register user for testing purposes
 * @param user to register
 */
export default async function registerUser(user: {
  login: string;
  password: string;
}) {
  const response = await customFetch<AuthRegisterResponse>(
    USER_ENDPOINTS.AUTH.REGISTER, 
    { body: user, method: "POST" }
  )
  return response
}
