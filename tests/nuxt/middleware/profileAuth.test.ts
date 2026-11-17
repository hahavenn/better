/**
 * Tests for profile access.
 *
 * @module-tag profile
 * @module-tag auth
 */
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getAuthLocationMock, navigateToMock, useAuthRedirectMock, user } =
  vi.hoisted(() => ({
    getAuthLocationMock: vi.fn(),
    navigateToMock: vi.fn(),
    useAuthRedirectMock: vi.fn(),
    user: {
      __v_isRef: true,
      value: null as {
        id: string;
      } | null,
    },
  }));

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
mockNuxtImport("useUserSession", () => () => ({
  user,
}));

vi.mock("~/composables/useAuthRedirect.js", () => ({
  default: useAuthRedirectMock,
}));

import profileAuth from "~/middleware/profileAuth";

type SettingsMiddleware = (to: { fullPath: string; path: string }) => unknown;

const middleware = profileAuth as unknown as SettingsMiddleware;

describe("profile auth middleware", () => {
  beforeEach(() => {
    navigateToMock.mockReset();
    getAuthLocationMock.mockReset().mockReturnValue({
      path: "/en/auth",
      query: {
        backUrl: "/en/profile?tab=security#password",
      },
    });
    useAuthRedirectMock.mockReset().mockReturnValue({
      getAuthLocation: getAuthLocationMock,
    });
    user.value = null;
  });

  it("redirects an anonymous visitor to authorization", () => {
    middleware({
      fullPath: "/en/profile?tab=security#password",
      path: "/en/profile",
    });

    expect(useAuthRedirectMock).toHaveBeenCalledWith(
      "/en/profile?tab=security#password",
    );
    expect(getAuthLocationMock).toHaveBeenCalledWith();
    expect(navigateToMock).toHaveBeenCalledWith({
      path: "/en/auth",
      query: {
        backUrl: "/en/profile?tab=security#password",
      },
    });
  });

  it("allows an authenticated visitor to open a profile", () => {
    user.value = {
      id: "user-id",
    };

    const result = middleware({
      fullPath: "/en/profile",
      path: "/en/profile",
    });

    expect(result).toBeUndefined();
    expect(navigateToMock).not.toHaveBeenCalled();
  });
});
