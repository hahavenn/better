/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { ensureValidUserSessionMock, getUserSessionMock } = vi.hoisted(() => ({
  ensureValidUserSessionMock: vi.fn(),
  getUserSessionMock: vi.fn(),
}));

vi.mock("nuxt/server", () => ({
  defineEventHandler: (handler: (event: object) => object) => (event: object) =>
    handler({
      legacy: event,
    }),
}));

vi.mock("#imports", () => ({
  getUserSession: getUserSessionMock,
}));

vi.mock("~~/server/guards/ensureValidUserSession.js", () => ({
  default: ensureValidUserSessionMock,
}));

import ensureAuth from "~~/server/guards/ensureAuth.js";

type Event = Parameters<typeof ensureAuth>[0];

describe("ensureAuth", () => {
  const event = {} as Event;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delegates the loaded session to session validation", async () => {
    const session = {
      user: {
        id: "user-id",
      },
    };
    getUserSessionMock.mockResolvedValue(session);
    ensureValidUserSessionMock.mockResolvedValue("user-id");

    const result = await ensureAuth(event);

    expect(result).toBe("user-id");
    expect(getUserSessionMock).toHaveBeenCalledWith({
      legacy: event,
    });
    expect(ensureValidUserSessionMock).toHaveBeenCalledWith(
      {
        legacy: event,
      },
      session,
    );
  });

  it("passes through a validation error", async () => {
    const error = {
      status: 401,
      statusText: "Unauthorized",
    };
    getUserSessionMock.mockResolvedValue({});
    ensureValidUserSessionMock.mockRejectedValue(error);

    await expect(ensureAuth(event)).rejects.toBe(error);
  });
});
