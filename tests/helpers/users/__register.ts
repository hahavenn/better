import type { UsersAuthRegisterResponse } from "~~/shared/apiResponses/users/auth/register.js";
import type { UserCredentials } from "~~/shared/types/users.js";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "../api/index.js";

/**
 * Register user for testing purposes and return fetch-function with session
 *
 * @param user to register
 *
 * @returns data for further fetch
 */
export default async function (user: UserCredentials) {
  const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
    body: JSON.stringify(user),
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(response.statusMessage ?? `HTTP ${response.status}`);
  }
  const Cookie = response.headers.getSetCookie().join("; ");
  const body: UsersAuthRegisterResponse = await response.json();

  return {
    Cookie,
    status: response.status,
    statusMessage: response.statusMessage,
    type: response.type,
    user: body,
  };
}
