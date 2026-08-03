import type { UsersAuthLogInResponse } from "../../../shared/apiResponses/users/auth/logIn.js";

import { USERS_ENDPOINTS } from "../../../shared/constants/users.js";

import customFetch from "../api/customFetch.js";

/**
 * Log in user for testing purposes and return fetch-function with session
 *
 * @param user to log in
 *
 * @returns fetch-function with auth session
 */
export default async function logInUser(user: {
  username: string;
  password: string;
}) {
  const loginResponse = await customFetch.raw<UsersAuthLogInResponse>(
    USERS_ENDPOINTS.AUTH.LOG_IN,
    {
      body: user,
      method: "POST",
    },
  );
  if (typeof loginResponse._data?.id !== "string") {
    throw new Error("Authentication failed");
  }

  const fetchWithSession = <T>(
    url: Parameters<typeof customFetch>[0],
    options: Parameters<typeof customFetch>[1] = {
      method: "GET",
    },
  ) => {
    // @ts-expect-error: don't want to resolve type conflict, it's just works :)
    return customFetch.raw<T>(url, {
      ...options,
      headers: {
        Cookie: loginResponse.headers.getSetCookie().join("; "),
      },
    });
  };

  return {
    fetchWithSession,
    userId: loginResponse._data?.id,
  };
}
