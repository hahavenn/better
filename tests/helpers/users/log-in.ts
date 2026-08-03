import type { UsersAuthLogInResponse } from "../../../shared/apiResponses/users/auth/logIn.js";

import { USERS_ENDPOINTS } from "../../../shared/constants/users.js";

import customFetch from "../api/customFetch.js";

/**
 * Log in user for testing purposes
 * @param user to log in
 */
export default async function logInUser(user: {
  username: string;
  password: string;
}) {
  return await customFetch.raw<UsersAuthLogInResponse>(
    USERS_ENDPOINTS.AUTH.LOG_IN,
    {
      body: user,
      method: "POST",
    },
  );
}
