import type { UsersAuthRegisterResponse } from "../../../shared/apiResponses/users/auth/register.js";

import { USERS_ENDPOINTS } from "../../../shared/constants/users.js";

import customFetch from "../api/customFetch.js";

/**
 * Register user for testing purposes and return fetch-function with session
 *
 * @param user to register
 *
 * @returns fetch-function with auth session
 */
export default async function registerUser(user: {
  username: string;
  password: string;
}) {
  const registerResponse = await customFetch.raw<UsersAuthRegisterResponse>(
    USERS_ENDPOINTS.AUTH.REGISTER,
    {
      body: user,
      method: "POST",
    },
  );
  if (typeof registerResponse._data?.id !== "string") {
    throw new Error("Registration failed");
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
        Cookie: registerResponse.headers.getSetCookie().join("; "),
      },
    });
  };

  return {
    fetchWithSession,
    userId: registerResponse._data.id,
  };
}
