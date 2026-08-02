import type { UsersAuthRegisterResponse } from "../../../shared/apiResponses/users/auth/register.js";

import { USER_ENDPOINTS } from "../../../shared/constants/users.js";

import customFetch from "../api/customFetch.js";

/**
 * Register user for testing purposes
 * @param user to register
 */
export default async function registerUser(user: {
  username: string;
  password: string;
}) {
  const response = await customFetch<UsersAuthRegisterResponse>(
    USER_ENDPOINTS.AUTH.REGISTER,
    {
      body: user,
      method: "POST",
    },
  );
  return response;
}
