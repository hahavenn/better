import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbUser } from "~~/server/types/user.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import createUser from "~~/server/services/users/__createUser.js";

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

const { hashPasswordMock, usersRepositoryMock } = vi.hoisted(() => ({
  hashPasswordMock: vi.fn(),
  usersRepositoryMock: {
    create: vi.fn(),
  },
}));

vi.mock("#imports", () => ({
  hashPassword: hashPasswordMock,
}));

vi.mock("~~/server/repositories/users/index.js", () => ({
  default: usersRepositoryMock,
}));

const __createBaseUser = (overrides: Partial<DbUser> = {}): DbUser =>
  ({
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "user-id",
    password: "hashed-password",
    updatedAt: "2026-09-01T00:00:00.000Z",
    username: "username",
    ...overrides,
  }) as DbUser;

describe("users service createUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates user with hashed password, generated id and matching timestamps", async () => {
    hashPasswordMock.mockResolvedValue("hashed-password");
    usersRepositoryMock.create.mockResolvedValue({
      data: __createBaseUser(),
    });

    const result = await createUser({
      password: "password",
      username: "username",
    });

    expect(hashPasswordMock).toHaveBeenCalledWith("password");

    const created = usersRepositoryMock.create.mock.calls[0]?.[0];
    expect(created?.password).toBe("hashed-password");
    expect(created?.username).toBe("username");
    expect(created?.id).toMatch(UUID_V4_REGEX);
    expect(created?.createdAt).toMatch(ISO_DATETIME_REGEX);
    expect(created?.updatedAt).toBe(created?.createdAt);

    expect(result).toEqual({
      data: __createBaseUser(),
    });
  });

  it("returns repository error as is", async () => {
    const error = {
      code: CustomError.codes.DUPLICATE,
      message: "User already exist",
    };
    hashPasswordMock.mockResolvedValue("hashed-password");
    usersRepositoryMock.create.mockResolvedValue({
      error,
    });

    const result = await createUser({
      password: "password",
      username: "taken",
    });

    expect(result).toEqual({
      error,
    });
  });
});
