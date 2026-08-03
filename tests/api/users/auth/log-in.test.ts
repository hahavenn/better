import { beforeAll, describe, it } from "vitest";

import type { UsersAuthLogInResponse } from "../../../../shared/apiResponses/users/auth/logIn.js";

import { USERS_ENDPOINTS } from "../../../../shared/constants/users.js";

import checkAuth from "../../../helpers/api/checkAuth.js";
import customFetch from "../../../helpers/api/customFetch.js";
import registerUser from "../../../helpers/users/register.js";

describe(USERS_ENDPOINTS.AUTH.LOG_IN, () => {
  const userToLogIn = {
    password: "auth_login",
    username: "auth_login",
  };
  let userId: string;

  beforeAll(async () => {
    userId = (await registerUser(userToLogIn)).user.id;
  });

  it("should log in an existing user", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify(userToLogIn),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(true);
    expect(response.status).toBe(200);

    const body = (await response.json()) as UsersAuthLogInResponse;
    expect(body.username).toBe(userToLogIn.username);
    expect(body.id).toBe(userId);
  });

  it("shouldn't log in a non-existing user", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: "hardpassword",
        username: "big_boss",
      }),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(404);
    expect(response.statusText).toBe(
      `User with provided username 'big_boss' doesn't exist`,
    );
  });

  it("shouldn't log in user with incorrect password", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: "invalidpassword",
        username: userToLogIn.username,
      }),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(401);
    expect(response.statusText).toBe("Invalid password");
  });

  it("shouldn't log in user with invalid username", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: "password",
        username: "admin**#((@(*@*",
      }),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    );
  });

  it("shouldn't log in user with long username", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: "password",
        username: "hahahahahahahahahahavenn",
      }),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Max username length is 20");
  });

  it("shouldn't log in user with non-string username", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: "password",
        username: 123,
      }),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("shouldn't log in user with non-string password", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: 123,
        username: userToLogIn.username,
      }),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");
  });

  it("shouldn't log in user with long password", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password:
          "some very long password above 64 symbols, i don't know how many i need to write, hope it will be enough",
        username: userToLogIn.username,
      }),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Max password length is 64");
  });

  it("shouldn't log in user with incorrect body", async ({ expect }) => {
    const response = await customFetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify(123),
      method: "POST",
    });

    expect(checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Invalid input: expected object, received number",
    );
  });
});
