import { describe, it } from "vitest";

import type { UsersAuthLogInResponse } from "~~/shared/apiResponses/users/auth/logIn.js";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import ApiHelper from "../../../helpers/api/index.js";
import UsersHelper from "../../../helpers/users/index.js";

describe(USERS_ENDPOINTS.AUTH.LOG_IN, () => {
  function logInUser(user: unknown) {
    return ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
      body: JSON.stringify(user),
      method: "POST",
    });
  }

  it("should log in an existing user", async ({ expect }) => {
    const userToLogIn = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    const registered = await UsersHelper.register(userToLogIn);

    const response = await logInUser(userToLogIn);

    expect(ApiHelper.checkAuth(response)).toBe(true);
    expect(response.status).toBe(200);

    const body: UsersAuthLogInResponse = await response.json();

    expect(body.id).toBe(registered.user.id);
    expect(body.username).toBe(userToLogIn.username);
  });

  it("should log in twice with the same credentials", async ({ expect }) => {
    const userToLogIn = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    await UsersHelper.register(userToLogIn);

    const firstLogIn = await logInUser(userToLogIn);

    expect(ApiHelper.checkAuth(firstLogIn)).toBe(true);
    expect(firstLogIn.status).toBe(200);

    const secondLogIn = await logInUser(userToLogIn);

    expect(ApiHelper.checkAuth(secondLogIn)).toBe(true);
    expect(secondLogIn.status).toBe(200);
  });

  it("should not change user data in database on log in", async ({
    expect,
  }) => {
    const userToLogIn = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    await UsersHelper.register(userToLogIn);

    const userBefore = await UsersHelper.getByUsernameFromDb(
      userToLogIn.username,
    );

    const response = await logInUser(userToLogIn);

    expect(response.status).toBe(200);

    const userAfter = await UsersHelper.getByUsernameFromDb(
      userToLogIn.username,
    );

    expect(userAfter).toStrictEqual(userBefore);
    UsersHelper.expectToMatch(userToLogIn, userAfter);
  });

  it("should not log in with username in different case", async ({
    expect,
  }) => {
    const userToLogIn = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    await UsersHelper.register(userToLogIn);

    const response = await logInUser({
      password: userToLogIn.password,
      username: userToLogIn.username.toUpperCase(),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(404);
    expect(response.statusText).toBe(
      `User with provided username '${userToLogIn.username.toUpperCase()}' doesn't exist`,
    );

    await UsersHelper.ensureNotInDb(userToLogIn.username.toUpperCase());
  });

  it("shouldn't log in a non-existing user", async ({ expect }) => {
    const username = ApiHelper.generate();

    const response = await logInUser({
      password: ApiHelper.generate(),
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(404);
    expect(response.statusText).toBe(
      `User with provided username '${username}' doesn't exist`,
    );

    await UsersHelper.ensureNotInDb(username);
  });

  it("shouldn't log in user with incorrect password", async ({ expect }) => {
    const userToLogIn = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    await UsersHelper.register(userToLogIn);

    const response = await logInUser({
      password: ApiHelper.generate(),
      username: userToLogIn.username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(401);
    expect(response.statusText).toBe("Invalid password");
  });

  it("shouldn't log in with empty body", async ({ expect }) => {
    const response = await logInUser("");

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
  });

  it("shouldn't log in with missing username", async ({ expect }) => {
    const response = await logInUser({
      password: ApiHelper.generate(),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("shouldn't log in with missing password", async ({ expect }) => {
    const response = await logInUser({
      username: ApiHelper.generate(),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");
  });

  it("shouldn't log in with empty username", async ({ expect }) => {
    const response = await logInUser({
      password: ApiHelper.generate(),
      username: "",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username can't be empty");

    await UsersHelper.ensureNotInDb("");
  });

  it("shouldn't log in with empty password", async ({ expect }) => {
    const userToLogIn = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    await UsersHelper.register(userToLogIn);

    const response = await logInUser({
      password: "",
      username: userToLogIn.username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password can't be empty");
  });

  it("shouldn't log in with long username", async ({ expect }) => {
    const response = await logInUser({
      password: ApiHelper.generate(),
      username: "a".repeat(MAX_USERNAME_LENGTH + 1),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      `Max username length is ${MAX_USERNAME_LENGTH}`,
    );
  });

  it("shouldn't log in with long password", async ({ expect }) => {
    const userToLogIn = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    await UsersHelper.register(userToLogIn);

    const response = await logInUser({
      password: "a".repeat(MAX_PASSWORD_LENGTH + 1),
      username: userToLogIn.username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      `Max password length is ${MAX_PASSWORD_LENGTH}`,
    );
  });

  it("shouldn't log in with invalid username characters", async ({
    expect,
  }) => {
    const response = await logInUser({
      password: ApiHelper.generate(),
      username: "admin**#((@(*@*",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    );
  });

  it("shouldn't log in with non-string username", async ({ expect }) => {
    const response = await logInUser({
      password: ApiHelper.generate(),
      username: 123,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("shouldn't log in with null username", async ({ expect }) => {
    const response = await logInUser({
      password: ApiHelper.generate(),
      username: null,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("shouldn't log in with non-string password", async ({ expect }) => {
    const response = await logInUser({
      password: 123,
      username: ApiHelper.generate(),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");
  });

  it("shouldn't log in with null password", async ({ expect }) => {
    const response = await logInUser({
      password: null,
      username: ApiHelper.generate(),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");
  });

  it("shouldn't log in with unexpected property", async ({ expect }) => {
    const response = await logInUser({
      password: ApiHelper.generate(),
      unexpectedProperty: "unexpected",
      username: ApiHelper.generate(),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe('Unrecognized key: "unexpectedProperty"');
  });

  it("shouldn't log in with server-generated fields", async ({ expect }) => {
    const response = await logInUser({
      createdAt: new Date().toISOString(),
      id: "test-id",
      password: ApiHelper.generate(),
      updatedAt: new Date().toISOString(),
      username: ApiHelper.generate(),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      'Unrecognized keys: "createdAt", "id", "updatedAt"',
    );
  });

  it("shouldn't log in with incorrect body type", async ({ expect }) => {
    const response = await logInUser(123);

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Invalid input: expected object, received number",
    );
  });
});
