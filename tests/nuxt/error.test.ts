import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import type { NuxtError } from "nuxt/app";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AppHeader from "~/components/AppHeader.vue";
import AppHeaderControls from "~/components/AppHeaderControls.vue";
import AppShell from "~/components/AppShell.vue";
import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";
import ErrorPage from "~/error.vue";

const { activeError, clearErrorMock, isPageLoading, pageScrollY } = vi.hoisted(
  () => ({
    activeError: {
      __v_isRef: true,
      value: undefined as NuxtError | undefined,
    },
    clearErrorMock: vi.fn(),
    isPageLoading: {
      __v_isRef: true,
      value: false,
    },
    pageScrollY: {
      __v_isRef: true,
      value: 0,
    },
  }),
);

mockNuxtImport("clearError", () => clearErrorMock);
mockNuxtImport("useError", () => () => activeError);
mockNuxtImport(
  "useLocalePath",
  () => () => (path: string) => (path === "/" ? "/en" : `/en${path}`),
);
mockNuxtImport("useUserSession", () => () => ({
  clear: vi.fn(),
  fetch: vi.fn(),
  loggedIn: {
    __v_isRef: true,
    value: false,
  },
  ready: {
    __v_isRef: true,
    value: true,
  },
  session: {
    __v_isRef: true,
    value: {},
  },
  user: {
    __v_isRef: true,
    value: null,
  },
}));
mockNuxtImport("useWindowScroll", () => () => ({
  y: pageScrollY,
}));
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop: {
      __v_isRef: true,
      value: false,
    },
  }),
}));
vi.mock("~/composables/usePageLoading.ts", () => ({
  default: () => isPageLoading,
}));

function createError(statusCode: number): NuxtError {
  return {
    fatal: true,
    message: "Sensitive internal message",
    name: "Error",
    stack: "Sensitive internal stack",
    statusCode,
    toJSON: () => ({
      message: "Sensitive internal message",
      statusCode,
    }),
    unhandled: true,
  };
}

describe("error page", () => {
  beforeEach(() => {
    activeError.value = undefined;
    clearErrorMock.mockReset();
    clearErrorMock.mockResolvedValue(undefined);
    sessionStorage.clear();
  });

  it("shows the not-found content for 404", async () => {
    const wrapper = await mountSuspended(ErrorPage, {
      props: {
        error: createError(404),
      },
    });

    expect(wrapper.get("h1").text()).toBe("Page not found :(");
    expect(wrapper.find("p").exists()).toBe(false);
    expect(wrapper.get('[data-action-log="error.home"]').text()).toBe(
      "Go to the home page",
    );
    await vi.waitFor(() => expect(document.title).toBe("Page not found :("));
  });

  it("shows safe generic content for another 4xx error", async () => {
    const wrapper = await mountSuspended(ErrorPage, {
      props: {
        error: createError(403),
      },
    });

    expect(wrapper.get("h1").text()).toBe("Something went wrong :(");
    expect(wrapper.find("p").exists()).toBe(false);
  });

  it("shows safe server guidance for a 5xx error", async () => {
    const wrapper = await mountSuspended(ErrorPage, {
      props: {
        error: createError(500),
      },
    });

    expect(wrapper.get("h1").text()).toBe("Something went wrong :(");
    expect(wrapper.get("p").text()).toBe(
      "A server error occurred. Contact the administrator so they can review the error logs and, if necessary, pass the details to the developers",
    );
    expect(wrapper.text()).not.toContain("Sensitive internal message");
    expect(wrapper.text()).not.toContain("Sensitive internal stack");
  });

  it("uses the safe generic fallback outside the supported status ranges", async () => {
    const wrapper = await mountSuspended(ErrorPage, {
      props: {
        error: createError(302),
      },
    });

    expect(wrapper.get("h1").text()).toBe("Something went wrong :(");
    expect(wrapper.find("p").exists()).toBe(false);
  });

  it("clears the error and redirects home only once while navigation is pending", async () => {
    let resolveNavigation: (() => void) | undefined;
    clearErrorMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveNavigation = resolve;
      }),
    );
    const wrapper = await mountSuspended(ErrorPage, {
      props: {
        error: createError(404),
      },
    });
    const homeButton = wrapper.get('[data-action-log="error.home"]');

    await homeButton.trigger("click");

    expect(clearErrorMock).toHaveBeenCalledOnce();
    expect(clearErrorMock).toHaveBeenCalledWith({
      redirect: "/en",
    });
    expect(homeButton.attributes("aria-busy")).toBe("true");

    await homeButton.trigger("click");

    expect(clearErrorMock).toHaveBeenCalledOnce();

    resolveNavigation?.();
  });

  it("renders the shared interactive shell and clears an error from header navigation", async () => {
    activeError.value = createError(404);
    const wrapper = await mountSuspended(ErrorPage, {
      props: {
        error: activeError.value,
      },
    });

    expect(wrapper.findComponent(AppShell).exists()).toBe(true);
    expect(wrapper.findComponent(AppHeader).exists()).toBe(true);
    expect(wrapper.findComponent(AppHeaderControls).exists()).toBe(true);
    expect(wrapper.findComponent(UiToastHost).exists()).toBe(true);

    await wrapper.get("header a").trigger("click");

    await vi.waitFor(() => expect(clearErrorMock).toHaveBeenCalledOnce());
    expect(clearErrorMock).toHaveBeenCalledWith();
  });
});
