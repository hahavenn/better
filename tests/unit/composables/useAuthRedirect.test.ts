/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const { redirectBackMock, useBackUrlMock, useLocalePathMock, withBackUrlMock } =
  vi.hoisted(() => ({
    redirectBackMock: vi.fn(),
    useBackUrlMock: vi.fn(),
    useLocalePathMock: vi.fn(),
    withBackUrlMock: vi.fn(),
  }));

vi.mock("#imports", () => ({
  useLocalePath: useLocalePathMock,
}));

vi.mock("~~/app/composables/useBackUrl.js", () => ({
  default: useBackUrlMock,
}));

import useAuthRedirect from "~~/app/composables/useAuthRedirect.js";

describe("useAuthRedirect", () => {
  beforeEach(() => {
    redirectBackMock.mockReset().mockResolvedValue(undefined);
    useLocalePathMock
      .mockReset()
      .mockReturnValue((path: string) =>
        path === "/" ? "/en/" : `/en${path}`,
      );
    withBackUrlMock.mockReset().mockReturnValue({
      path: "/en/auth",
      query: {
        backUrl: "/en/settings/account",
      },
    });
    useBackUrlMock.mockReset().mockReturnValue({
      redirectBack: redirectBackMock,
      withBackUrl: withBackUrlMock,
    });
  });

  it("builds localized authorization with the supplied return route", () => {
    const { getAuthLocation } = useAuthRedirect();

    expect(getAuthLocation("/en/settings/account")).toEqual({
      path: "/en/auth",
      query: {
        backUrl: "/en/settings/account",
      },
    });
    expect(withBackUrlMock).toHaveBeenCalledWith(
      "/en/auth",
      "/en/settings/account",
    );
  });

  it("passes an injected default return route to the general mechanism", () => {
    useAuthRedirect("/en/settings/account?source=middleware");

    expect(useBackUrlMock).toHaveBeenCalledWith(
      "/en/settings/account?source=middleware",
    );
  });

  it("lets the general mechanism use the current route by default", () => {
    const { getAuthLocation } = useAuthRedirect();

    getAuthLocation();

    expect(withBackUrlMock).toHaveBeenCalledWith("/en/auth", undefined);
  });

  it("returns to a safe target with localized home and auth policy", async () => {
    const { redirectAfterAuth } = useAuthRedirect();

    await redirectAfterAuth();

    expect(redirectBackMock).toHaveBeenCalledWith("/en/", {
      exclude: [
        "/en/auth",
      ],
    });
  });
});
