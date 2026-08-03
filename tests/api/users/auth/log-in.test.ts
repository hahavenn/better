import { beforeAll, describe, it } from "vitest";

import type { UsersAuthLogInResponse } from "../../../../shared/apiResponses/users/auth/logIn.js";

import { USERS_ENDPOINTS } from "../../../../shared/constants/users.js";

import checkAuth from "../../../helpers/api/checkAuth.js";
import customFetch from "../../../helpers/api/customFetch.js";
import registerUser from "../../../helpers/users/register.js";

describe(USERS_ENDPOINTS.AUTH.LOG_IN, () => {
  const userToLogIn = {
    password: "hahavenn",
    username: "hahavenn_username",
  } as const;
  let userId: string;

  beforeAll(async () => {
    const response = await registerUser(userToLogIn);
    userId = response._data?.id;
  });

  it("should log in an existing user", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
      {
        body: userToLogIn,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(true);
    expect(response.status).toBe(200);
    expect(response._data?.username).toBe(userToLogIn.username);
    expect(response._data?.id).toBe(userId);
  });

  it("shouldn't log in a non-existing user", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
      {
        body: {
          password: "hardpassword",
          username: "big_boss",
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(404);
    expect(response.statusText).toBe(
      `User with provided username 'big_boss' doesn't exist`,
    );
  });

  it("shouldn't log in user with incorrect password", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
      {
        body: {
          password: "invalidpassword",
          username: userToLogIn.username,
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(401);
    expect(response.statusText).toBe("Invalid password");
  });

  it("shouldn't log in user with invalid username", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
      {
        body: {
          password: "password",
          username: "admin**#((@(*@*",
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

  it("shouldn't log in user with long username", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
      {
        body: {
          password: "password",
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

  it("shouldn't log in user with non-string username", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
      {
        body: {
          password: "password",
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

  it("shouldn't log in user with non-string password", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
      {
        body: {
          password: 123,
          username: userToLogIn.username,
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");
  });

  it("shouldn't log in user with long password", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
      {
        body: {
          password:
            "some very long password above 64 symbols, i don't know how many i need to write, hope it will be enough",
          username: userToLogIn.username,
        },
        ignoreResponseError: true,
        method: "POST",
      },
    );

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Max password length is 64");
  });

  it("shouldn't log in user with incorrect body", async ({ expect }) => {
    const response = await customFetch.raw<UsersAuthLogInResponse>(
      USERS_ENDPOINTS.AUTH.LOG_IN,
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
