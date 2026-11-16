/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

const { createErrorMock, invalidateMock, usersServiceMock } = vi.hoisted(
  () => ({
    createErrorMock: vi.fn((error: unknown) => error),
    invalidateMock: vi.fn(() =>
      Promise.reject({
        status: 401,
      }),
    ),
    usersServiceMock: {
      getSessionFields: vi.fn(),
    },
  }),
);

vi.mock("nuxt/server", () => ({
  createError: createErrorMock,
}));
vi.mock("~~/server/services/users/index.js", () => ({
  default: usersServiceMock,
}));
vi.mock("~~/server/utils/session/invalidateUserSession.js", () => ({
  default: invalidateMock,
}));

import ensureValidUserSession from "~~/server/guards/ensureValidUserSession.js";

type Event = Parameters<typeof ensureValidUserSession>[0];
type Session = Parameters<typeof ensureValidUserSession>[1];

describe("ensureValidUserSession", () => {
  const event = {} as Event;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the user id when stored and cookie versions match", async () => {
    usersServiceMock.getSessionFields.mockResolvedValue({
      data: {
        id: "user-id",
        sessionVersion: 2,
        username: "user",
      },
    });

    await expect(
      ensureValidUserSession(event, {
        id: "session-id",
        secure: {
          sessionVersion: 2,
        },
        user: {
          id: "user-id",
          username: "user",
        },
      } as Session),
    ).resolves.toBe("user-id");
    expect(usersServiceMock.getSessionFields).toHaveBeenCalledWith("user-id");
    expect(invalidateMock).not.toHaveBeenCalled();
  });

  it("rejects a session without private version and clears an identified user", async () => {
    await expect(
      ensureValidUserSession(event, {
        id: "session-id",
        user: {
          id: "user-id",
          username: "user",
        },
      } as Session),
    ).rejects.toEqual({
      status: 401,
    });
    expect(invalidateMock).toHaveBeenCalledWith(event);
  });

  it("throws unauthorized for an anonymous session", async () => {
    await expect(ensureValidUserSession(event, {} as Session)).rejects.toEqual({
      status: 401,
      statusText: "Unauthorized",
    });
    expect(invalidateMock).not.toHaveBeenCalled();
  });

  it("invalidates an outdated session version", async () => {
    usersServiceMock.getSessionFields.mockResolvedValue({
      data: {
        id: "user-id",
        sessionVersion: 3,
        username: "user",
      },
    });

    await expect(
      ensureValidUserSession(event, {
        id: "session-id",
        secure: {
          sessionVersion: 2,
        },
        user: {
          id: "user-id",
          username: "user",
        },
      } as Session),
    ).rejects.toEqual({
      status: 401,
    });
    expect(invalidateMock).toHaveBeenCalledWith(event);
  });

  it("maps retry failures to 503", async () => {
    usersServiceMock.getSessionFields.mockResolvedValue({
      error: {
        code: CustomError.codes.RETRY,
        message: "Retry later",
      },
    });

    await expect(
      ensureValidUserSession(event, {
        id: "session-id",
        secure: {
          sessionVersion: 1,
        },
        user: {
          id: "user-id",
          username: "user",
        },
      } as Session),
    ).rejects.toEqual({
      status: 503,
      statusText: "Retry later",
    });
  });

  it("invalidates a removed user", async () => {
    usersServiceMock.getSessionFields.mockResolvedValue({
      error: {
        code: CustomError.codes.NOT_FOUND,
        message: "Not found",
      },
    });

    await expect(
      ensureValidUserSession(event, {
        id: "session-id",
        secure: {
          sessionVersion: 1,
        },
        user: {
          id: "user-id",
          username: "user",
        },
      } as Session),
    ).rejects.toEqual({
      status: 401,
    });
    expect(invalidateMock).toHaveBeenCalledWith(event);
  });
});
