/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  clearUserSessionMock,
  localeRouteMock,
  navigateToMock,
  resetSessionStateMock,
} = vi.hoisted(() => ({
  clearUserSessionMock: vi.fn(),
  localeRouteMock: vi.fn(() => "/en/"),
  navigateToMock: vi.fn(),
  resetSessionStateMock: vi.fn(),
}));

vi.mock("#imports", () => ({
  navigateTo: navigateToMock,
  useLocaleRoute: () => localeRouteMock,
  useUserSession: () => ({
    clear: clearUserSessionMock,
  }),
}));

vi.mock("~~/app/utils/user/resetSessionState.js", () => ({
  default: resetSessionStateMock,
}));

import PATHS from "~~/app/constants/app/paths.js";

import logout from "~~/app/utils/user/logout.js";

describe("logout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearUserSessionMock.mockResolvedValue(undefined);
    navigateToMock.mockResolvedValue(undefined);
  });

  it("clears the session, resets space state and navigates home", async () => {
    await logout();

    expect(clearUserSessionMock).toHaveBeenCalledTimes(1);
    expect(resetSessionStateMock).toHaveBeenCalledTimes(1);
    expect(localeRouteMock).toHaveBeenCalledTimes(1);
    expect(localeRouteMock).toHaveBeenCalledWith({
      path: PATHS.HOME,
    });
    expect(navigateToMock).toHaveBeenCalledTimes(1);
    expect(navigateToMock).toHaveBeenCalledWith("/en/");
  });

  it("does not reset state or navigate when clearing the session fails", async () => {
    const error = new Error("Session clearing failed");
    clearUserSessionMock.mockRejectedValue(error);

    await expect(logout()).rejects.toBe(error);
    expect(resetSessionStateMock).not.toHaveBeenCalled();
    expect(localeRouteMock).not.toHaveBeenCalled();
    expect(navigateToMock).not.toHaveBeenCalled();
  });
});
