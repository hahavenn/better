import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PATHS from "~/constants/app/paths";

const { navigateToMock, user } = vi.hoisted(() => ({
  navigateToMock: vi.fn(),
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

import settingsAuth from "~/middleware/settingsAuth";

type SettingsMiddleware = (to: { path: string }) => unknown;

const middleware = settingsAuth as unknown as SettingsMiddleware;

describe("settings auth middleware", () => {
  beforeEach(() => {
    navigateToMock.mockReset();
    user.value = null;
  });

  it("redirects an anonymous visitor to authorization", () => {
    middleware({
      path: "/en/settings/account",
    });

    expect(navigateToMock).toHaveBeenCalledWith("/en/auth");
  });

  it("redirects the settings root to the first section", () => {
    user.value = {
      id: "user-id",
    };

    middleware({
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
      path: "/en/settings/notifications",
    });

    expect(result).toBeUndefined();
    expect(navigateToMock).not.toHaveBeenCalled();
  });
});
