import type z from "zod";
import { UserCredentialsZodSchema } from "~~/shared/zod/user";

import useCustomFetch from "~/hooks/useCustomFetch";
import AUTH_ENDPOINTS from "~~/shared/constants/endpoints/auth";

import type { AuthLoginResponse } from "~~/shared/types/api_response/auth/login";
import type { ErrorResponse } from "~~/shared/types/api_response/error";

const AuthService = {
  async login(data: z.infer<typeof UserCredentialsZodSchema>): Promise<AuthLoginResponse|ErrorResponse> {
    const userCredentialsParse = UserCredentialsZodSchema.safeParse(data);
    if(!userCredentialsParse.success) {
      return {
        message: userCredentialsParse.error.issues[0]?.message ?? "Incorrect user credentials",
      }
    }

    const response = await useCustomFetch<
      AuthLoginResponse,
      ErrorResponse
    >({
      url: AUTH_ENDPOINTS.LOGIN,
      body: data,
      method: "POST"
    });

    if(!response || "message" in response) {
      return {
        message: response?.message ?? "Unknown error"
      }
    }

    return {
      userId: response.userId,
      login: response.login
    }
  }
};

export default AuthService;