import { beforeAll, describe, it } from "vitest";

import type { UsersAuthLogInResponse } from "~~/shared/apiResponses/users/auth/logIn.js";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import ApiHelper from "../../../helpers/api/index.js";
import UsersHelper from "../../../helpers/users/index.js";

describe(USERS_ENDPOINTS.AUTH.LOG_IN, () => {
  const userToLogIn = {
    password: ApiHelper.generate(),
    username: ApiHelper.generate(),
  };
  let userId: string;

  beforeAll(async () => {
    userId = (await UsersHelper.register(userToLogIn)).user.id;
  });

  it("should log in an existing user", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify(userToLogIn),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(true);
    expect(response.status).toBe(200);

    const body = (await response.json()) as UsersAuthLogInResponse;
    expect(body.username).toBe(userToLogIn.username);
    expect(body.id).toBe(userId);
  });

  it("shouldn't log in a non-existing user", async ({ expect }) => {
    const username = ApiHelper.generate();
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: ApiHelper.generate(),
        username,
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(404);
    expect(response.statusText).toBe(
      `User with provided username '${username}' doesn't exist`,
    );
  });

  it("shouldn't log in user with incorrect password", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: ApiHelper.generate(),
        username: userToLogIn.username,
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(401);
    expect(response.statusText).toBe("Invalid password");
  });

  it("shouldn't log in user with invalid username", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: ApiHelper.generate(),
        username: "admin**#((@(*@*",
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    );
  });

  it("shouldn't log in user with long username", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: ApiHelper.generate(),
        username: "a".repeat(MAX_USERNAME_LENGTH + 1),
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      `Max username length is ${MAX_USERNAME_LENGTH}`,
    );
  });

  it("shouldn't log in user with non-string username", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: ApiHelper.generate(),
        username: 123,
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("shouldn't log in user with non-string password", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: 123,
        username: userToLogIn.username,
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");
  });

  it("shouldn't log in user with long password", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        password: "a".repeat(MAX_PASSWORD_LENGTH + 1),
        username: userToLogIn.username,
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      `Max password length is ${MAX_PASSWORD_LENGTH}`,
    );
  });

  it("shouldn't log in user with unexpected property", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify({
        ...userToLogIn,
        unexpectedProperty: "unexpected",
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe('Unrecognized key: "unexpectedProperty"');
  });

  it("shouldn't log in user with incorrect body", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify(123),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Invalid input: expected object, received number",
    );
  });
});
