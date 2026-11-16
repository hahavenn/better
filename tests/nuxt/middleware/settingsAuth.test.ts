/**
 * Tests for settings and auth.
 *
 * @module-tag settings
 * @module-tag auth
 */
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PATHS from "~/constants/app/paths";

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

import settingsAuth from "~/middleware/settingsAuth";

type SettingsMiddleware = (to: { fullPath: string; path: string }) => unknown;

const middleware = settingsAuth as unknown as SettingsMiddleware;

describe("settings auth middleware", () => {
  beforeEach(() => {
    navigateToMock.mockReset();
    getAuthLocationMock.mockReset().mockReturnValue({
      path: "/en/auth",
      query: {
        backUrl: "/en/settings/account?tab=security#password",
      },
    });
    useAuthRedirectMock.mockReset().mockReturnValue({
      getAuthLocation: getAuthLocationMock,
    });
    user.value = null;
  });

  it("redirects an anonymous visitor to authorization", () => {
    middleware({
      fullPath: "/en/settings/account?tab=security#password",
      path: "/en/settings/account",
    });

    expect(useAuthRedirectMock).toHaveBeenCalledWith(
      "/en/settings/account?tab=security#password",
    );
    expect(getAuthLocationMock).toHaveBeenCalledWith();
    expect(navigateToMock).toHaveBeenCalledWith({
      path: "/en/auth",
      query: {
        backUrl: "/en/settings/account?tab=security#password",
      },
    });
  });

  it("redirects the settings root to the first section", () => {
    user.value = {
      id: "user-id",
    };

    middleware({
      fullPath: "/en/settings",
      path: "/en/settings",
    });

    expect(navigateToMock).toHaveBeenCalledWith(
      `/en${PATHS.SETTINGS.ACCOUNT}`,
      {
        replace: true,
      },
    );
  });

  it("allows an authenticated visitor to open a settings section", () => {
    user.value = {
      id: "user-id",
    };

    const result = middleware({
      fullPath: "/en/settings/notifications",
      path: "/en/settings/notifications",
    });

    expect(result).toBeUndefined();
    expect(navigateToMock).not.toHaveBeenCalled();
  });
});
