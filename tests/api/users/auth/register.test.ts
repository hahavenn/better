import { describe, it } from "vitest";

import type { UsersAuthRegisterResponse } from "../../../../shared/apiResponses/users/auth/register.js";

import { USERS_ENDPOINTS } from "../../../../shared/constants/users.js";

import checkAuth from "../../../helpers/api/checkAuth.js";
import customFetch from "../../../helpers/api/customFetch.js";

describe(USERS_ENDPOINTS.AUTH.REGISTER, () => {
  const userToRegister = {
    password: "auth_register",
    username: "auth_register",
  };

  it("should register a new user", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify(userToRegister),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(true);
    expect(response.status).toBe(201);

    const body = (await response.json()) as UsersAuthRegisterResponse;

    expect(body.username).toBe(userToRegister.username);
    expect(body.id).toBeTypeOf("string");
  });

  it("shouldn't register an existing user", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthRegisterResponse>(
      USERS_ENDPOINTS.AUTH.REGISTER,
      {
        body: userToRegister,
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(409);
    expect(response.statusText).toBe(
      `User with username "${userToRegister.username}" already exist`,
    );
  });

  it("shouldn't register a new user with invalid username", async ({
    expect,
  }) => {
    const response = await customFetch.raw<UsersAuthRegisterResponse>(
      USERS_ENDPOINTS.AUTH.REGISTER,
      {
        body: {
          password: "qwerty",
          username: "*1&@!!!",
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    );
  });

  it("shouldn't register a new user with long username", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthRegisterResponse>(
      USERS_ENDPOINTS.AUTH.REGISTER,
      {
        body: {
          password: "qwerty",
          username: "hahahahahahahahahahavenn",
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Max username length is 20");
  });

  it("shouldn't register a new user with non-string username", async ({
    expect,
  }) => {
    const response = await customFetch.raw<UsersAuthRegisterResponse>(
      USERS_ENDPOINTS.AUTH.REGISTER,
      {
        body: {
          password: "qwerty",
          username: 123,
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("shouldn't register a new user with non-string password", async ({
    expect,
  }) => {
    const response = await customFetch.raw<UsersAuthRegisterResponse>(
      USERS_ENDPOINTS.AUTH.REGISTER,
      {
        body: {
          password: 123,
          username: "hahavenn",
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");
  });

  it("shouldn't register a new user with long password", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthRegisterResponse>(
      USERS_ENDPOINTS.AUTH.REGISTER,
      {
        body: {
          password:
            "some very long password above 64 symbols, i don't know how many i need to write, hope it will be enough",
          username: "hahavenn",
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Max password length is 64");
  });

  it("shouldn't register a new user with incorrect body", async ({
    expect,
  }) => {
    const response = await customFetch.raw<UsersAuthRegisterResponse>(
      USERS_ENDPOINTS.AUTH.REGISTER,
      {
        body: JSON.stringify(123),
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Invalid input: expected object, received number",
    );
  });
});
