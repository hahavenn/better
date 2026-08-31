import { describe, it } from "vitest";

import type { UsersAuthRegisterResponse } from "~~/shared/apiResponses/users/auth/register.js";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import ApiHelper from "../../../helpers/api/index.js";
import UsersHelper from "../../../helpers/users/index.js";

describe(USERS_ENDPOINTS.AUTH.REGISTER, () => {
  function registerUser(user: unknown) {
    return ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify(user),
      method: "POST",
    });
  }

  it("should register a new user", async ({ expect }) => {
    const userToRegister = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    const response = await registerUser(userToRegister);

    expect(ApiHelper.checkAuth(response)).toBe(true);
    expect(response.status).toBe(201);

    const body: UsersAuthRegisterResponse = await response.json();

    expect(body.id)._toBeUUIDv4();
    expect(body.username).toBe(userToRegister.username);

    const user = await UsersHelper.getByUsernameFromDb(userToRegister.username);

    UsersHelper.expectToMatch(userToRegister, user);
  });

  it("should not register an existing user", async ({ expect }) => {
    const userToRegister = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    await registerUser(userToRegister);

    const userBefore = await UsersHelper.getByUsernameFromDb(
      userToRegister.username,
    );

    const response = await registerUser(userToRegister);

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(409);
    expect(response.statusText).toBe(
      `User with username "${userToRegister.username}" already exist`,
    );

    const userAfter = await UsersHelper.getByUsernameFromDb(
      userToRegister.username,
    );

    expect(userAfter).toStrictEqual(userBefore);
  });

  it("should allow user to log in after registration with the same credentials", async ({
    expect,
  }) => {
    const userToRegister = {
      password: ApiHelper.generate(),
      username: ApiHelper.generate(),
    };

    const response = await registerUser(userToRegister);

    expect(ApiHelper.checkAuth(response)).toBe(true);
    expect(response.status).toBe(201);

    const user = await UsersHelper.getByUsernameFromDb(userToRegister.username);

    UsersHelper.expectToMatch(userToRegister, user);

    const logInResponse = await UsersHelper.logIn(userToRegister);

    expect(logInResponse.status).toBe(200);
    expect(logInResponse.Cookie).toContain("nuxt-session");
  });

  it("should register with username at max length boundary", async ({
    expect,
  }) => {
    const userToRegister = {
      // uuid v4 is 36 characters long, so the total length is exactly 40
      password: ApiHelper.generate(),
      username: `${"a".repeat(MAX_USERNAME_LENGTH - 36)}${ApiHelper.generate()}`,
    };

    const response = await registerUser(userToRegister);

    expect(ApiHelper.checkAuth(response)).toBe(true);
    expect(response.status).toBe(201);

    const user = await UsersHelper.getByUsernameFromDb(userToRegister.username);

    UsersHelper.expectToMatch(userToRegister, user);
  });

  it("should register with unicode username", async ({ expect }) => {
    const userToRegister = {
      password: ApiHelper.generate(),
      // hieroglyphs, dash, cyrillic, underscore and digits
      username: `用户-кириллица_${ApiHelper.generate()}`.slice(
        0,
        MAX_USERNAME_LENGTH,
      ),
    };

    const response = await registerUser(userToRegister);

    expect(ApiHelper.checkAuth(response)).toBe(true);
    expect(response.status).toBe(201);

    const user = await UsersHelper.getByUsernameFromDb(userToRegister.username);

    UsersHelper.expectToMatch(userToRegister, user);
  });

  it("should not register with empty body", async ({ expect }) => {
    const response = await registerUser("");

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
  });

  it("should not register with missing username", async ({ expect }) => {
    const response = await registerUser({
      password: ApiHelper.generate(),
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("should not register with missing password", async ({ expect }) => {
    const username = ApiHelper.generate();

    const response = await registerUser({
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with empty username", async ({ expect }) => {
    const response = await registerUser({
      password: ApiHelper.generate(),
      username: "",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username can't be empty");

    await UsersHelper.ensureNotInDb("");
  });

  it("should not register with empty password", async ({ expect }) => {
    const username = ApiHelper.generate();

    const response = await registerUser({
      password: "",
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password can't be empty");

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with long username", async ({ expect }) => {
    const username = "a".repeat(MAX_USERNAME_LENGTH + 1);

    const response = await registerUser({
      password: ApiHelper.generate(),
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      `Max username length is ${MAX_USERNAME_LENGTH}`,
    );

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with long password", async ({ expect }) => {
    const username = ApiHelper.generate();

    const response = await registerUser({
      password: "a".repeat(MAX_PASSWORD_LENGTH + 1),
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      `Max password length is ${MAX_PASSWORD_LENGTH}`,
    );

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with invalid username characters", async ({
    expect,
  }) => {
    const username = "*1&@!!!";

    const response = await registerUser({
      password: ApiHelper.generate(),
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    );

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with non-string username", async ({ expect }) => {
    const username = 123;

    const response = await registerUser({
      password: ApiHelper.generate(),
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("should not register with null username", async ({ expect }) => {
    const response = await registerUser({
      password: ApiHelper.generate(),
      username: null,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Username must be string");
  });

  it("should not register with non-string password", async ({ expect }) => {
    const username = ApiHelper.generate();

    const response = await registerUser({
      password: 123,
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with null password", async ({ expect }) => {
    const username = ApiHelper.generate();

    const response = await registerUser({
      password: null,
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with unexpected property", async ({ expect }) => {
    const username = ApiHelper.generate();

    const response = await registerUser({
      password: ApiHelper.generate(),
      unexpectedProperty: "unexpected",
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe('Unrecognized key: "unexpectedProperty"');

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with server-generated fields", async ({ expect }) => {
    const username = ApiHelper.generate();

    const response = await registerUser({
      createdAt: new Date().toISOString(),
      id: "test-id",
      password: ApiHelper.generate(),
      updatedAt: new Date().toISOString(),
      username,
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      'Unrecognized keys: "createdAt", "id", "updatedAt"',
    );

    await UsersHelper.ensureNotInDb(username);
  });

  it("should not register with incorrect body type", async ({ expect }) => {
    const response = await registerUser(123);

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Invalid input: expected object, received number",
    );
  });

  it("should create two users with same password but different usernames with different hashes", async ({
    expect,
  }) => {
    const password = ApiHelper.generate();
    const username1 = ApiHelper.generate();
    const username2 = ApiHelper.generate();

    await registerUser({
      password,
      username: username1,
    });

    await registerUser({
      password,
      username: username2,
    });

    const user1 = await UsersHelper.getByUsernameFromDb(username1);
    const user2 = await UsersHelper.getByUsernameFromDb(username2);

    expect(user1.password).not.toBe(user2.password);
  });
});
