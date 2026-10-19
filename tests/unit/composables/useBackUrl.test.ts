import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RouteLocationRaw } from "vue-router";

const { navigateToMock, resolveMock, route } = vi.hoisted(() => ({
  navigateToMock: vi.fn(),
  resolveMock: vi.fn(),
  route: {
    fullPath: "/en/current?filter=open#active",
    query: {} as Record<string, unknown>,
  },
}));

vi.mock("#imports", () => ({
  navigateTo: navigateToMock,
  useRouter: () => ({
    currentRoute: {
      value: route,
    },
    resolve: resolveMock,
  }),
}));

import useBackUrl from "~~/app/composables/useBackUrl.js";

const URL_PARSING_ORIGIN = "http://internal.invalid";

function resolveRoute(location: RouteLocationRaw) {
  const rawPath =
    typeof location === "string" ? location : (location.path ?? "/");
  const url = new URL(rawPath, URL_PARSING_ORIGIN);

  if (typeof location !== "string") {
    for (const [key, value] of Object.entries(location.query ?? {})) {
      if (typeof value === "string") {
        url.searchParams.set(key, value);
      }
    }

    if (location.hash) {
      url.hash = location.hash;
    }
  }

  return {
    fullPath: `${url.pathname}${url.search}${url.hash}`,
    hash: url.hash,
    path: url.pathname,
    query: Object.fromEntries(url.searchParams),
  };
}

describe("useBackUrl", () => {
  beforeEach(() => {
    navigateToMock.mockReset().mockResolvedValue(undefined);
    resolveMock.mockReset().mockImplementation(resolveRoute);
    route.fullPath = "/en/current?filter=open#active";
    route.query = {};
  });

  it("adds the current full route without losing destination query or hash", () => {
    const { withBackUrl } = useBackUrl();

    expect(
      withBackUrl({
        hash: "#form",
        path: "/en/intermediate",
        query: {
          mode: "edit",
        },
      }),
    ).toEqual({
      hash: "#form",
      path: "/en/intermediate",
      query: {
        backUrl: "/en/current?filter=open#active",
        mode: "edit",
      },
    });
  });

  it("accepts and normalizes an explicit internal return route", () => {
    const { withBackUrl } = useBackUrl();

    expect(
      withBackUrl("/en/intermediate", "/en/a folder?value=two words#part"),
    ).toEqual({
      hash: "",
      path: "/en/intermediate",
      query: {
        backUrl: "/en/a%20folder?value=two%20words#part",
      },
    });
  });

  it("uses an injected default instead of the router's current route", () => {
    const { withBackUrl } = useBackUrl("/en/injected?source=middleware#part");

    expect(withBackUrl("/en/intermediate")).toEqual({
      hash: "",
      path: "/en/intermediate",
      query: {
        backUrl: "/en/injected?source=middleware#part",
      },
    });
  });

  it.each([
    "https://example.com/path",
    "//example.com/path",
    "/\\example.com/path",
    "relative/path",
    "http://[invalid",
  ])("does not attach unsafe return URL %s", (backUrl) => {
    const { withBackUrl } = useBackUrl();

    expect(
      withBackUrl(
        {
          path: "/en/intermediate",
          query: {
            backUrl: "/stale",
            mode: "edit",
          },
        },
        backUrl,
      ),
    ).toEqual({
      hash: "",
      path: "/en/intermediate",
      query: {
        mode: "edit",
      },
    });
  });

  it("does not attach a return URL pointing to the intermediate route", () => {
    const { withBackUrl } = useBackUrl();

    expect(
      withBackUrl("/en/intermediate", "/en/intermediate?mode=edit#form"),
    ).toEqual({
      hash: "",
      path: "/en/intermediate",
      query: {},
    });
  });

  it("resolves a safe internal return route with its query and hash", () => {
    route.query = {
      backUrl: "/en/settings/notifications?source=header#preferences",
    };
    const { resolveBackUrl } = useBackUrl();

    expect(resolveBackUrl("/en/")).toBe(
      "/en/settings/notifications?source=header#preferences",
    );
  });

  it.each([
    undefined,
    [
      "/en/first",
      "/en/second",
    ],
    "https://example.com/path",
    "//example.com/path",
    "/\\example.com/path",
    "relative/path",
  ])("uses the fallback for invalid query value %j", (backUrl) => {
    route.query = {
      backUrl,
    };
    const { resolveBackUrl } = useBackUrl();

    expect(resolveBackUrl("/en/?from=fallback#home")).toBe(
      "/en/?from=fallback#home",
    );
  });

  it("uses the fallback when the normalized path is excluded", () => {
    route.query = {
      backUrl: "/en/auth?mode=login#form",
    };
    const { resolveBackUrl } = useBackUrl();

    expect(
      resolveBackUrl("/en/", {
        exclude: [
          "/en/auth",
          "/en/onboarding",
        ],
      }),
    ).toBe("/en/");
  });

  it("returns with history replacement", async () => {
    route.query = {
      backUrl: "/en/settings/account",
    };
    const { redirectBack } = useBackUrl();

    await redirectBack("/en/", {
      exclude: [
        "/en/auth",
      ],
    });

    expect(navigateToMock).toHaveBeenCalledWith("/en/settings/account", {
      replace: true,
    });
  });
});
