/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { DbUser } from "~~/server/types/user.js";

import {
  ISO_DATETIME_REGEX,
  UUID_V4_REGEX,
} from "~~/shared/constants/regexes.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import createUser from "~~/server/services/users/__createUser.js";

const { hashPasswordMock, userSettingsRepositoryMock, usersRepositoryMock } =
  vi.hoisted(() => ({
    hashPasswordMock: vi.fn(),
    userSettingsRepositoryMock: {
      runCreateTransaction: vi.fn(),
    },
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
vi.mock("~~/server/repositories/userSettings/index.js", () => ({
  default: userSettingsRepositoryMock,
}));

const __createBaseUser = (overrides: Partial<DbUser> = {}): DbUser =>
  ({
    createdAt: "2026-09-01T00:00:00.000Z",
    id: "user-id",
    password: "hashed-password",
    sessionVersion: 1,
    updatedAt: "2026-09-01T00:00:00.000Z",
    username: "username",
    ...overrides,
  }) as DbUser;

describe("users service createUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates user with hashed password, generated id and matching timestamps", {
    tags: [
      "settings",
    ],
  }, async () => {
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
    expect(usersRepositoryMock.create).toHaveBeenCalledWith(
      created,
      expect.any(Function),
    );

    const createSettings = usersRepositoryMock.create.mock.calls[0]?.[1];
    const transaction = {};
    userSettingsRepositoryMock.runCreateTransaction.mockResolvedValue({
      data: {
        success: true,
      },
    });
    await createSettings(transaction);
    expect(
      userSettingsRepositoryMock.runCreateTransaction,
    ).toHaveBeenCalledWith(transaction, {
      acknowledgedSpaceCreationTutorial: false,
      acknowledgedSpaceTutorials: [],
      animationsDisabled: false,
      dateFormat: "locale",
      relativeDatesEnabled: true,
      timeFormat: "locale",
      timeSecondsEnabled: false,
      timeZone: null,
      weekStartsOn: "locale",
      infoToastsEnabled: true,
      successToastsEnabled: true,
      themePalette: "neutral",
      uploadsAutoExpandEnabled: true,
      userId: created?.id,
    });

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
