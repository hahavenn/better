/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { describe, expect, it, vi } from "vitest";

import { SESSION_ENDED_COOKIE } from "~~/shared/constants/users.js";

const mocks = vi.hoisted(() => ({
  clear: vi.fn(),
  cookie: vi.fn(),
}));
vi.mock("#imports", () => ({
  clearUserSession: mocks.clear,
}));
vi.mock("nuxt/server", () => ({
  createError: (value: object) => value,
  setCookie: mocks.cookie,
}));

import invalidateUserSession from "~~/server/utils/session/invalidateUserSession.js";

describe("invalidateUserSession", () => {
  it("clears authentication before setting the short-lived browser signal and rejecting", async () => {
    const event = {} as never;
    await expect(invalidateUserSession(event)).rejects.toEqual({
      status: 401,
      statusText: "Session ended",
    });
    expect(mocks.clear).toHaveBeenCalledWith(event);
    expect(mocks.cookie).toHaveBeenCalledWith(
      event,
      SESSION_ENDED_COOKIE,
      "1",
      {
        httpOnly: false,
        maxAge: 60,
        path: "/",
        sameSite: "lax",
      },
    );
    expect(mocks.clear.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.cookie.mock.invocationCallOrder[0] ?? 0,
    );
  });
});
