import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import type { NuxtError } from "nuxt/app";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useNuxtApp } from "#imports";

import { DEFAULT_USER_SETTINGS } from "~~/shared/constants/users.js";

import useThemePaletteStore from "~/stores/themePalette.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

import AppHeader from "~/components/AppHeader.vue";
import AppHeaderControls from "~/components/AppHeaderControls.vue";
import AppShell from "~/components/AppShell.vue";
import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";
import ErrorPage from "~/error.vue";

const {
  activeError,
  clearErrorMock,
  isPageLoading,
  loggedIn,
  pageScrollY,
  settingsRequestMock,
} = await vi.hoisted(async () => ({
  activeError: {
    __v_isRef: true,
    value: undefined as NuxtError | undefined,
  },
  clearErrorMock: vi.fn(),
  isPageLoading: {
    __v_isRef: true,
    value: false,
  },
  loggedIn: (await import("vue")).shallowRef(false),
  pageScrollY: {
    __v_isRef: true,
    value: 0,
  },
  settingsRequestMock: vi.fn(),
}));

mockNuxtImport("clearError", () => clearErrorMock);
mockNuxtImport("useError", () => () => activeError);
mockNuxtImport(
  "useLocalePath",
  () => () => (path: string) => (path === "/" ? "/en" : `/en${path}`),
);
mockNuxtImport("useUserSession", () => () => ({
  clear: vi.fn(),
  fetch: vi.fn(),
  loggedIn,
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
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default: () => (url: string, options?: unknown) =>
    url === "/api/users/me/avatar"
      ? Promise.resolve({
          ok: true,
          data: {
            avatar: null,
          },
        })
      : settingsRequestMock(url, options),
}));

enableAutoUnmount(afterEach);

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
    loggedIn.value = false;
    useUserSettingsStore(useNuxtApp().$pinia).reset();
    settingsRequestMock.mockReset();
    settingsRequestMock.mockResolvedValue({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "forest",
      },
    });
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
        error: createError(400),
      },
    });

    expect(wrapper.get("h1").text()).toBe("Something went wrong :(");
    expect(wrapper.find("p").exists()).toBe(false);
  });

  it("shows localized forbidden guidance without exposing internal details", {
    tags: [
      "admin",
    ],
  }, async () => {
    const wrapper = await mountSuspended(ErrorPage, {
      props: {
        error: createError(403),
      },
    });
    expect(wrapper.get("h1").text()).toBe("Access denied");
    expect(wrapper.get("p").text()).toBe(
      "You don't have permission to view this page",
    );
    expect(wrapper.text()).not.toContain("Sensitive internal");
    await wrapper.get('[data-action-log="error.home"]').trigger("click");
    expect(clearErrorMock).toHaveBeenCalledWith({
      redirect: "/en",
    });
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

  it.each([
    404,
    500,
  ])(
    "loads the authenticated theme on a direct %i screen and reacts to random and logout",
    {
      tags: [
        "settings",
        "auth",
      ],
    },
    async (statusCode) => {
      loggedIn.value = true;
      const wrapper = await mountSuspended(ErrorPage, {
        props: {
          error: createError(statusCode),
        },
        global: {
          stubs: {
            AppHeader: true,
            UiToastHost: true,
            UploadsPanel: true,
          },
        },
      });
      const button = wrapper.get<HTMLButtonElement>(
        '[data-action-log="error.home"]',
      );
      expect(settingsRequestMock).toHaveBeenCalledOnce();
      expect(
        button.element.style.getPropertyValue("--ui-button-bg-default"),
      ).toBe("var(--plt-forest-bg-default)");

      const settings = useUserSettingsStore(useNuxtApp().$pinia);
      settings.settings = {
        ...settings.settings,
        themePalette: "random",
      };
      await flushPromises();
      expect(
        button.element.style.getPropertyValue("--ui-button-bg-default"),
      ).toBe(
        `var(--plt-${useThemePaletteStore(useNuxtApp().$pinia).randomPalette}-bg-default)`,
      );

      loggedIn.value = false;
      await flushPromises();
      expect(
        button.element.style.getPropertyValue("--ui-button-bg-default"),
      ).toBe("var(--plt-neutral-bg-default)");
      expect(settings.isLoaded).toBe(false);
    },
  );

  it("keeps the error screen usable when loading its theme fails", {
    tags: [
      "settings",
    ],
  }, async () => {
    loggedIn.value = true;
    settingsRequestMock.mockResolvedValue({
      ok: false,
      error: {
        cancelled: false,
        code: 500,
        message: null,
      },
    });
    const wrapper = await mountSuspended(ErrorPage, {
      props: {
        error: createError(500),
      },
      global: {
        stubs: {
          AppHeader: true,
          UiToastHost: true,
          UploadsPanel: true,
        },
      },
    });
    expect(wrapper.get("h1").text()).toBe("Something went wrong :(");
    const button = wrapper.get<HTMLButtonElement>(
      '[data-action-log="error.home"]',
    );
    expect(
      button.element.style.getPropertyValue("--ui-button-bg-default"),
    ).toBe("var(--plt-neutral-bg-default)");
    await button.trigger("click");
    expect(clearErrorMock).toHaveBeenCalledWith({
      redirect: "/en",
    });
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
