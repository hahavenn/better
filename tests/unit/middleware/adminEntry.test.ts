/**
 * Administrative navigation and access lifecycle.
 *
 * @module-tag admin
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cookie: "",
  browser: null as string | null,
  navigate: vi.fn(),
}));
vi.mock("#imports", () => ({
  defineNuxtRouteMiddleware: (handler: unknown) => handler,
  useCookieLocale: () => ({
    value: mocks.cookie,
  }),
  useBrowserLocale: () => mocks.browser,
  useNuxtApp: () => ({
    $i18n: {
      locales: [
        {
          code: "en",
        },
        {
          code: "ru",
        },
      ],
      locale: "en",
    },
  }),
  useLocalePath: () => (path: string, locale: string) => `/${locale}${path}`,
  navigateTo: mocks.navigate,
}));

import middleware from "~/middleware/adminEntry.global.js";

const run = middleware as unknown as (to: {
  path: string;
  query: object;
  hash: string;
}) => unknown;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.cookie = "";
  mocks.browser = null;
});
describe("administrative entry", () => {
  it.each([
    [
      "ru",
      "en",
      "ru",
    ],
    [
      "invalid",
      "ru",
      "ru",
    ],
    [
      "invalid",
      "de",
      "en",
    ],
  ])("resolves cookie=%s browser=%s", (cookie, browser, expected) => {
    mocks.cookie = cookie;
    mocks.browser = browser;
    run({
      path: "/admin/",
      query: {
        a: "1",
      },
      hash: "#overview",
    });
    expect(mocks.navigate).toHaveBeenCalledWith(
      {
        path: `/${expected}/admin`,
        query: {
          a: "1",
        },
        hash: "#overview",
      },
      {
        replace: true,
      },
    );
  });
  it("does not intercept other routes", () => {
    run({
      path: "/en/admin",
      query: {},
      hash: "",
    });
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});
