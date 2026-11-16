/**
 * Tests for spaces and auth.
 *
 * @module-tag spaces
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
mockNuxtImport("useUserSession", () => () => ({
  user,
}));

vi.mock("~/composables/useAuthRedirect.js", () => ({
  default: useAuthRedirectMock,
}));

import createAuth from "~/middleware/createAuth";

type CreateMiddleware = (to: { fullPath: string }) => unknown;

const middleware = createAuth as unknown as CreateMiddleware;

describe("create auth middleware", () => {
  beforeEach(() => {
    navigateToMock.mockReset();
    getAuthLocationMock.mockReset().mockReturnValue({
      path: "/en/auth",
      query: {
        backUrl: "/en/create?source=space#form",
      },
    });
    useAuthRedirectMock.mockReset().mockReturnValue({
      getAuthLocation: getAuthLocationMock,
    });
    user.value = null;
  });

  it("redirects an anonymous visitor to authorization with the create route", () => {
    middleware({
      fullPath: "/en/create?source=space#form",
    });

    expect(useAuthRedirectMock).toHaveBeenCalledWith(
      "/en/create?source=space#form",
    );
    expect(getAuthLocationMock).toHaveBeenCalledWith();
    expect(navigateToMock).toHaveBeenCalledWith({
      path: "/en/auth",
      query: {
        backUrl: "/en/create?source=space#form",
      },
    });
  });

  it("allows an authenticated visitor to open the create page", () => {
    user.value = {
      id: "user-id",
    };

    const result = middleware({
      fullPath: "/en/create",
    });

    expect(result).toBeUndefined();
    expect(navigateToMock).not.toHaveBeenCalled();
  });
});
