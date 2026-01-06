import { describe, test } from "vitest";
import { v4 } from "uuid";
import { createSigner } from "fast-jwt";

import useCustomFetch from "../../../app/hooks/useCustomFetch";
import AUTH_ENDPOINTS from "../../../shared/constants/endpoints/auth";

import registerUser from "../../helpers/user/register";
import loginUser from "../../helpers/user/login";

import type { AuthRefreshResponse } from "../../../shared/types/api_response/auth/refresh";
import type { ErrorResponse } from "../../../shared/types/api_response/error";
import type { DevAuthRefreshExpired } from "../../../shared/types/api_response/dev/auth/refresh_expired";

import COOKIE from "../../../server/constants/cookie";
import TOKEN_EXPIRATION_IN_TIME from "../../../server/constants/token";

const user = {
  login: "hahavenn_refresh",
  password: "hahavenn",
};

const accessJWTRegex =
  /access_jwt=([A-Za-z0-9-._~%]{1,}\.[A-Za-z0-9-._~%]{1,}\.[A-Za-z0-9-._~%]{1,}); Max-Age=900; Path=\/; HttpOnly; Secure; SameSite=Strict/;
const refreshJWTRegex =
  /refresh_jwt=([A-Za-z0-9-._~%]{1,}\.[A-Za-z0-9-._~%]{1,}\.[A-Za-z0-9-._~%]{1,}); Max-Age=21600; Path=\/api\/auth\/refresh; HttpOnly; Secure; SameSite=Strict/;

describe(AUTH_ENDPOINTS.REFRESH, () => {
  test("Get new pair jwt's", async ({ expect }) => {
    const signUpUserResponse = await registerUser(user);
    if (!signUpUserResponse) throw `No register user response`;

    if (!signUpUserResponse.setCookies[2]) {
      throw "setCookies changed";
    }

    const response = await useCustomFetch<AuthRefreshResponse, ErrorResponse>({
      url: AUTH_ENDPOINTS.REFRESH,
      baseUrl: process.env["SERVER_BASE_URL"],
      method: "POST",
      body: {
        userId: signUpUserResponse.userId,
      },
      headers: {
        Cookie: signUpUserResponse.setCookies[2]!,
      },
    });

    if (!response || "message" in response) {
      throw `Invalid response - ${JSON.stringify(response)}`;
    }

    expect(response.statusCode).toBe(200);
    expect(response.userId).toBe(signUpUserResponse.userId);

    const containsAccessJWT = response.setCookies.some((c) =>
      Boolean(c.match(accessJWTRegex))
    );
    expect(containsAccessJWT).toBe(true);
    const containsRefreshJWT = response.setCookies.some((c) =>
      Boolean(c.match(refreshJWTRegex))
    );
    expect(containsRefreshJWT).toBe(true);
  });

  test("Use self-signed refresh jwt", async ({ expect }) => {
    const signUpUserResponse = await loginUser(user);
    if (!signUpUserResponse) throw `No register user response`;

    if (!signUpUserResponse.setCookies[2]) {
      throw "setCookies changed";
    }

    const someSelfCreatedToken = createSigner({
      key: process.env["JWT_SECRET"],
      sub: signUpUserResponse.userId,
      expiresIn: TOKEN_EXPIRATION_IN_TIME.REFRESH,
      jti: v4(),
    })({});

    const response = await useCustomFetch<AuthRefreshResponse, ErrorResponse>({
      url: AUTH_ENDPOINTS.REFRESH,
      baseUrl: process.env["SERVER_BASE_URL"],
      method: "POST",
      body: {
        userId: signUpUserResponse.userId,
      },
      headers: {
        Cookie: signUpUserResponse.setCookies[2].replace(
          /refresh_jwt=[^;]*/,
          `refresh_jwt=${someSelfCreatedToken}`
        ),
      },
    });

    if (!response || !("message" in response)) {
      throw `Incorrect response - ${JSON.stringify(response)}`;
    }

    expect(response.message).toBe("Unauthorized");
    expect(response.statusCode).toBe(401);

    const access_jwt = response.setCookies.find((c) =>
      c.includes(COOKIE.ACCESS_JWT)
    );
    if (!access_jwt) throw "No access_jwt cookie";
    expect(access_jwt.includes("Max-Age=0")).toBe(true);

    const refresh_jwt = response.setCookies.find((c) =>
      c.includes(COOKIE.ACCESS_JWT)
    );
    if (!refresh_jwt) throw "No refresh_jwt cookie";
    expect(refresh_jwt.includes("Max-Age=0")).toBe(true);
  });

  test("Try used refresh token for another usage", async ({ expect }) => {
    const signUpUserResponse = await loginUser(user);
    if (!signUpUserResponse) throw `No register user response`;

    if (!signUpUserResponse.setCookies[2]) {
      throw "setCookies changed";
    }

    // Take new jwt pair
    const response1 = await useCustomFetch<AuthRefreshResponse, ErrorResponse>({
      url: AUTH_ENDPOINTS.REFRESH,
      baseUrl: process.env["SERVER_BASE_URL"],
      method: "POST",
      body: {
        userId: signUpUserResponse.userId,
      },
      headers: {
        Cookie: signUpUserResponse.setCookies[2],
      },
    });

    if (!response1 || "message" in response1) {
      throw `Invalid response - ${JSON.stringify(response1)}`;
    }

    expect(response1.statusCode).toBe(200);
    expect(response1.userId).toBe(signUpUserResponse.userId);

    const containsAccessJWT1 = response1.setCookies.some((c) =>
      Boolean(c.match(accessJWTRegex))
    );
    expect(containsAccessJWT1).toBe(true);
    const containsRefreshJWT1 = response1.setCookies.some((c) =>
      Boolean(c.match(refreshJWTRegex))
    );
    expect(containsRefreshJWT1).toBe(true);

    // Now our first refresh jwt should be invalid and removed from active tokes
    const response2 = await useCustomFetch<AuthRefreshResponse, ErrorResponse>({
      url: AUTH_ENDPOINTS.REFRESH,
      baseUrl: process.env["SERVER_BASE_URL"],
      method: "POST",
      body: {
        userId: signUpUserResponse.userId,
      },
      headers: {
        Cookie: signUpUserResponse.setCookies[2],
      },
    });

    if (!response2 || !("message" in response2)) {
      throw `Invalid response - ${JSON.stringify(response2)}`;
    }

    expect(response2.statusCode).toBe(401);
    expect(response2.message).toBe("Unauthorized");

    const containsAccessJWT2 = response2.setCookies.find((c) =>
      c.includes(COOKIE.ACCESS_JWT)
    );
    if (!containsAccessJWT2) throw "No access_jwt cookie";
    expect(containsAccessJWT2.includes("Max-Age=0")).toBe(true);

    const containsRefreshJWT2 = response2.setCookies.find((c) =>
      c.includes(COOKIE.REFRESH_JWT)
    );
    if (!containsRefreshJWT2) throw "No refresh_jwt cookie";
    expect(containsRefreshJWT2.includes("Max-Age=0")).toBe(true);
  });

  test("Use expired refresh jwt", async ({ expect }) => {
    const signUpUserResponse = await loginUser(user);
    if (!signUpUserResponse) throw `No register user response`;

    const expiredRefreshResponse = await useCustomFetch<
      DevAuthRefreshExpired,
      ErrorResponse
    >({
      url: "/api/dev/auth/refresh_expired",
      baseUrl: process.env["SERVER_BASE_URL"],
      method: "POST",
      body: {
        userId: signUpUserResponse.userId,
      },
    });
    if (!expiredRefreshResponse || "message" in expiredRefreshResponse) {
      throw `Invalid response - ${JSON.stringify(expiredRefreshResponse)}`;
    }

    const expiredRefreshJWT = expiredRefreshResponse.expiredRefreshJWT;

    const response = await useCustomFetch<AuthRefreshResponse, ErrorResponse>({
      url: AUTH_ENDPOINTS.REFRESH,
      baseUrl: process.env["SERVER_BASE_URL"],
      method: "POST",
      body: {
        userId: signUpUserResponse.userId,
      },
      headers: {
        Cookie: `${COOKIE.REFRESH_JWT}=${expiredRefreshJWT}; Max-Age=21600; Path=/api/auth/refresh; HttpOnly; Secure; SameSite=Strict`,
      },
    });

    if (!response || !("message" in response)) {
      throw `Incorrect response - ${JSON.stringify(response)}`;
    }

    expect(response.message).toBe("Unauthorized");
    expect(response.statusCode).toBe(401);

    const access_jwt = response.setCookies.find((c) =>
      c.includes(COOKIE.ACCESS_JWT)
    );
    if (!access_jwt) throw "No access_jwt cookie";
    expect(access_jwt.includes("Max-Age=0")).toBe(true);

    const refresh_jwt = response.setCookies.find((c) =>
      c.includes(COOKIE.ACCESS_JWT)
    );
    if (!refresh_jwt) throw "No refresh_jwt cookie";
    expect(refresh_jwt.includes("Max-Age=0")).toBe(true);
  });
});
