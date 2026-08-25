import { describe, it } from "vitest";

import type { UsersAuthRegisterResponse } from "~~/shared/apiResponses/users/auth/register.js";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import ApiHelper from "../../../helpers/api/index.js";

describe(USERS_ENDPOINTS.AUTH.REGISTER, () => {
  const userToRegister = {
    password: ApiHelper.generate(),
    username: ApiHelper.generate(),
  };

  it("should register a new user", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify(userToRegister),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(true);
    expect(response.status).toBe(201);

    const body = (await response.json()) as UsersAuthRegisterResponse;

    expect(body.username).toBe(userToRegister.username);
    expect(body.id)._toBeUUIDv4();
  });

  it("shouldn't register an existing user", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify(userToRegister),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(409);
    expect(response.statusText).toBe(
      `User with username "${userToRegister.username}" already exist`,
    );
  });

  it("shouldn't register a new user with invalid username", async ({
    expect,
  }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify({
        password: ApiHelper.generate(),
        username: "*1&@!!!",
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    );
  });

  it("shouldn't register a new user with long username", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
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

  it("shouldn't register a new user with non-string username", async ({
    expect,
  }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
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

  it("shouldn't register a new user with non-string password", async ({
    expect,
  }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify({
        password: 123,
        username: ApiHelper.generate(),
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe("Password must be string");
  });

  it("shouldn't register a new user with long password", async ({ expect }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify({
        password: "a".repeat(MAX_PASSWORD_LENGTH + 1),
        username: ApiHelper.generate(),
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe(
      `Max password length is ${MAX_PASSWORD_LENGTH}`,
    );
  });

  it("shouldn't register a new user with unexpected property", async ({
    expect,
  }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
      body: JSON.stringify({
        password: ApiHelper.generate(),
        unexpectedProperty: "unexpected",
        username: ApiHelper.generate(),
      }),
      method: "POST",
    });

    expect(ApiHelper.checkAuth(response)).toBe(false);
    expect(response.status).toBe(422);
    expect(response.statusText).toBe('Unrecognized key: "unexpectedProperty"');
  });

  it("shouldn't register a new user with incorrect body", async ({
    expect,
  }) => {
    const response = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.REGISTER, {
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
