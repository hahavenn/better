/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  session,
  clearUserSessionMock,
  localeRouteMock,
  navigateToMock,
  resetSessionStateMock,
} = vi.hoisted(() => ({
  session: {
    value: {
      user: {
        id: "current-user",
      },
    } as object | null,
  },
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
    session,
  }),
}));

vi.mock("~~/app/utils/user/resetSessionState.js", () => ({
  default: resetSessionStateMock,
}));

import PATHS from "~~/app/constants/app/paths.js";

import logout from "~~/app/utils/user/logout.js";

import useRequestsStore from "~~/app/stores/requests.js";

describe("logout", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    session.value = {
      user: {
        id: "current-user",
      },
    };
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
  it("aborts requests before session DELETE, blocks duplicates and resumes after navigation", async () => {
    const requests = useRequestsStore();
    const signal = requests.getSignal();
    clearUserSessionMock.mockImplementation(async () => {
      expect(signal.aborted).toBe(true);
      expect(requests.isBlocked).toBe(true);
      await logout();
    });
    navigateToMock.mockImplementation(() => {
      expect(requests.isBlocked).toBe(true);
    });
    await logout();
    expect(clearUserSessionMock).toHaveBeenCalledOnce();
    expect(requests.isBlocked).toBe(false);
    expect(requests.getSignal()).not.toBe(signal);
  });

  it("reopens requests after a failed logout without restoring the old signal", async () => {
    const requests = useRequestsStore();
    const previous = requests.getSignal();
    const previousSession = session.value;
    clearUserSessionMock.mockImplementation(() => {
      session.value = null;
      throw new Error("offline");
    });
    await expect(logout()).rejects.toThrow("offline");
    expect(previous.aborted).toBe(true);
    expect(session.value).toBe(previousSession);
    expect(requests.getSignal().aborted).toBe(false);
    expect(resetSessionStateMock).not.toHaveBeenCalled();
  });
});
