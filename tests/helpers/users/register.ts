import type { UsersAuthRegisterResponse } from "../../../shared/apiResponses/users/auth/register.js";

import { USERS_ENDPOINTS } from "../../../shared/constants/users.js";

import customFetch from "../api/customFetch.js";

/**
 * Register user for testing purposes and return fetch-function with session
 *
 * @param user to register
 *
 * @returns data for further fetch
 */
export default async function registerUser(user: {
  username: string;
  password: string;
}) {
  const response = await customFetch(USERS_ENDPOINTS.AUTH.REGISTER, {
    body: JSON.stringify(user),
    method: "POST",
  });
  console.log("response", response);
  if (!response.ok) {
    throw new Error(response.statusText);
  }
  const Cookie = response.headers.getSetCookie().join("; ");
  const body = (await response.json()) as UsersAuthRegisterResponse;

  return {
    Cookie,
    status: response.status,
    statusText: response.statusText,
    type: response.type,
    user: body,
  };
}
