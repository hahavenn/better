import useCustomFetch from "../../../app/hooks/useCustomFetch";

import type { AuthRegisterResponse } from "../../../shared/types/api_response/auth/register";
import type { ErrorResponse } from "../../../shared/types/api_response/error";

/**
 * Register user for testing purposes
 * @param user to register
 */
export default async function signUpUser(user: {
  login: string;
  password: string;
}) {
  const response = await useCustomFetch<AuthRegisterResponse, ErrorResponse>({
    url: "/api/auth/register",
    baseUrl: process.env["SERVER_BASE_URL"],
    method: "POST",
    body: user,
  });

  if (!response || "message" in response) {
    throw `Invalid response - ${JSON.stringify(response)}`;
  }

  return response;
}
