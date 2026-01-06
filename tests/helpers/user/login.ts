import useCustomFetch from "../../../app/hooks/useCustomFetch";
import AUTH_ENDPOINTS from "../../../shared/constants/endpoints/auth";

import type { AuthLoginResponse } from "../../../shared/types/api_response/auth/login";
import type { ErrorResponse } from "../../../shared/types/api_response/error";

/**
 * Login user for testing purposes
 * @param user to login
 */
export default async function signInUser(user: {
  login: string;
  password: string;
}) {
  const response = await useCustomFetch<AuthLoginResponse, ErrorResponse>({
    url: AUTH_ENDPOINTS.LOGIN,
    baseUrl: process.env["SERVER_BASE_URL"],
    method: "POST",
    body: user,
  });

  if (!response || "message" in response) {
    throw `Invalid response - ${JSON.stringify(response)}`;
  }

  return response;
}
