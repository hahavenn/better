import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineComponent, effectScope, h, inject } from "vue";
import { useNuxtApp } from "#imports";

import PATHS from "~/constants/app/paths";
import THEME_PALETTE_KEY from "~/constants/color/themePaletteKey.js";
import { DEFAULT_USER_SETTINGS } from "~~/shared/constants/users.js";

import useActionLoggerStore from "~/stores/actionLogger/index.js";
import useContextModeStore from "~/stores/contextMode.js";
import useThemePaletteStore from "~/stores/themePalette.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

import paletteSyncPlugin from "~/plugins/themePaletteSync.client.js";

import App from "~/app.vue";
import AppHeader from "~/components/AppHeader.vue";
import AppHeaderControls from "~/components/AppHeaderControls.vue";
import AppShell from "~/components/AppShell.vue";
import ErrorReportForm from "~/components/errorReports/ErrorReportForm.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";
import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";
import AppHeaderMessages from "~/components/AppHeader.locales.json" with {
  type: "json",
};
import AppHeaderControlsMessages from "~/components/AppHeaderControls.locales.json" with {
  type: "json",
};

const {
  broadcastData,
  finalizePendingLocaleChangeMock,
  isDesktop,
  isMobile,
  isPageLoading,
  pageScrollY,
  isTablet,
  locale,
  locales,
  loggedIn,
  logoutMock,
  settingsRequestMock,
  ready,
  session,
  setLocaleMock,
  user,
} = await vi.hoisted(async () => {
  const { shallowRef } = await import("vue");
  return {
    broadcastData: shallowRef<unknown>(),
    finalizePendingLocaleChangeMock: vi.fn().mockResolvedValue(undefined),
    isDesktop: {
      __v_isRef: true,
      value: false,
    },
    isMobile: {
      __v_isRef: true,
      value: true,
    },
    isPageLoading: {
      __v_isRef: true,
      value: false,
    },
    pageScrollY: {
      __v_isRef: true,
      value: 0,
    },
    isTablet: {
      __v_isRef: true,
      value: false,
    },
    locale: {
      __v_isRef: true,
      value: "en",
    },
    locales: {
      __v_isRef: true,
      value: [
        {
          code: "en",
          name: "English",
        },
        {
          code: "ru",
          name: "Русский",
        },
      ],
    },
    loggedIn: shallowRef(false),
    logoutMock: vi.fn(),
    settingsRequestMock: vi.fn(),
    ready: {
      __v_isRef: true,
      value: true,
    },
    session: {
      __v_isRef: true,
      value: {},
    },
    setLocaleMock: vi.fn(),
    user: shallowRef<{
      id: string;
      username: string;
    } | null>(null),
  };
});

mockNuxtImport("useI18n", () => () => ({
  finalizePendingLocaleChange: finalizePendingLocaleChangeMock,
  locale,
  locales,
  setLocale: setLocaleMock,
  t: (key: string) =>
    AppHeaderControlsMessages.en[
      key as keyof typeof AppHeaderControlsMessages.en
    ] ??
    AppHeaderMessages.en[key as keyof typeof AppHeaderMessages.en] ??
    key,
}));
mockNuxtImport("useUserSession", () => () => ({
  clear: vi.fn(),
  loggedIn,
  ready,
  session,
  user,
}));
mockNuxtImport("useBroadcastChannel", () => () => ({
  data: broadcastData,
  post: vi.fn(),
}));
mockNuxtImport("useWindowScroll", () => () => ({
  y: pageScrollY,
}));
vi.mock("~/composables/usePageLoading.ts", () => ({
  default: () => isPageLoading,
}));
vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => ({
    isDesktop,
    isMobile,
    isTablet,
  }),
}));
vi.mock("~/utils/user/logout.js", () => ({
  default: logoutMock,
}));

enableAutoUnmount(afterEach);
vi.mock("~/composables/useSafeFetch.ts", () => ({
  default:
    () =>
    (url: string, ...args: unknown[]) =>
      url === "/api/users/me/settings"
        ? settingsRequestMock(url, ...args)
        : Promise.resolve({
            ok: true,
            data: [],
          }),
}));
const PaletteConsumer = defineComponent(() => {
  const palette = inject(THEME_PALETTE_KEY);
  return () =>
    h(
      "output",
      {
        "aria-label": "Resolved theme",
      },
      palette?.value,
    );
});
function mountApp() {
  return mountSuspended(App, {
    global: {
      stubs: {
        NuxtPage: true,
      },
    },
  });
}

function mountThemeApp() {
  return mountSuspended(App, {
    global: {
      stubs: {
        AppHeader: true,
        UiToastHost: true,
        UploadsPanel: true,
        NuxtPage: PaletteConsumer,
      },
    },
  });
}

describe("app", () => {
  beforeEach(() => {
    isDesktop.value = false;
    isMobile.value = true;
    isPageLoading.value = false;
    pageScrollY.value = 0;
    isTablet.value = false;
    locale.value = "en";
    logoutMock.mockReset();
    finalizePendingLocaleChangeMock.mockClear();
    setLocaleMock.mockReset();
    setLocaleMock.mockImplementation((nextLocale: string) => {
      locale.value = nextLocale;

      return Promise.resolve();
    });
    loggedIn.value = false;
    user.value = null;
    broadcastData.value = undefined;
    useUserSettingsStore(useNuxtApp().$pinia).reset();
    settingsRequestMock.mockReset();
    settingsRequestMock.mockResolvedValue({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
      },
    });
  });

  it("owns the out-in fade outside NuxtPage and finalizes locale before entry", async () => {
    const wrapper = await mountSuspended(App, {
      global: {
        stubs: {
          AppShell: {
            template: "<slot />",
          },
          NuxtPage: true,
        },
      },
    });
    const transition = wrapper.getComponent({
      name: "Transition",
    });
    expect(transition.props("mode")).toBe("out-in");
    expect(transition.props("name")).toBe("page");
    expect(
      wrapper
        .getComponent({
          name: "NuxtPage",
        })
        .props("transition"),
    ).toBe(false);
    const beforeEnter = transition.props("onBeforeEnter");
    expect(beforeEnter).toBeTypeOf("function");
    if (typeof beforeEnter === "function") {
      await beforeEnter(document.createElement("div"));
    }
    expect(finalizePendingLocaleChangeMock).toHaveBeenCalledOnce();
  });

  it("outlines the header while the page is loading", async () => {
    isPageLoading.value = true;
    const wrapper = await mountApp();

    expect(wrapper.findComponent(AppShell).exists()).toBe(true);
    expect(wrapper.findComponent(AppHeader).exists()).toBe(true);
    expect(
      wrapper
        .getComponent({
          name: "UiContainer",
        })
        .props("isLoading"),
    ).toBe(true);
  });

  it("installs and releases application-level Escape ownership", async () => {
    const wrapper = await mountApp();
    const cleanup = vi.fn();
    const store = useContextModeStore();
    store.activate({
      owner: Symbol("test context"),
      onClose: cleanup,
    });
    globalThis.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
      }),
    );
    expect(cleanup).toHaveBeenCalledOnce();
    wrapper.unmount();
    store.activate({
      owner: Symbol("test context"),
      onClose: cleanup,
    });
    globalThis.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
      }),
    );
    expect(cleanup).toHaveBeenCalledOnce();
    store.reset();
  });

  it("adds a header border after the page is scrolled", async () => {
    const initialWrapper = await mountApp();

    expect(
      initialWrapper
        .getComponent({
          name: "UiContainer",
        })
        .props("withBorder"),
    ).toBe(false);

    initialWrapper.unmount();
    pageScrollY.value = 1;
    const scrolledWrapper = await mountApp();

    expect(
      scrolledWrapper
        .getComponent({
          name: "UiContainer",
        })
        .props("withBorder"),
    ).toBe(true);
  });

  it("links an anonymous visitor to authorization", {
    tags: [
      "auth",
    ],
  }, async () => {
    user.value = null;
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const userLink = wrapper.get(".dropdown_panel a:has(.user_name)");
    const userHref = userLink.attributes("href");

    if (!userHref) {
      throw new Error("The anonymous user link must have an href");
    }

    const userUrl = new URL(userHref, "http://better.local");

    expect(userUrl.pathname).toContain("/auth");
    expect(userUrl.searchParams.get("backUrl")).toBe("/en");
    expect(wrapper.findComponent(UiToastHost).exists()).toBe(true);

    await userLink.trigger("click");

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
  });

  it("links to documentation from mobile and desktop header controls", async () => {
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const mobileDocumentationLink = wrapper.get(
      '.dropdown_panel [data-action-log="documentation.open"]',
    );

    expect(mobileDocumentationLink.attributes("href")).toBe("/docs/");
    expect(mobileDocumentationLink.attributes("rel")).toBe(
      "noopener noreferrer",
    );
    expect(mobileDocumentationLink.attributes("target")).toBe("_blank");
    expect(mobileDocumentationLink.text()).toContain("Documentation");
    expect(mobileDocumentationLink.findComponent(UiIcon).props("icon")).toBe(
      "open_in_tab",
    );

    isDesktop.value = true;
    isMobile.value = false;
    await wrapper.vm.$nextTick();

    const desktopDocumentationLink = wrapper.get(
      '.desktop_controls [data-action-log="documentation.open"]',
    );

    expect(desktopDocumentationLink.attributes("href")).toBe("/docs/");
    expect(desktopDocumentationLink.attributes("rel")).toBe(
      "noopener noreferrer",
    );
    expect(desktopDocumentationLink.attributes("target")).toBe("_blank");
    expect(desktopDocumentationLink.findComponent(UiIcon).props("icon")).toBe(
      "open_in_tab",
    );
  });

  it("links to settings from mobile and desktop header controls", {
    tags: [
      "settings",
    ],
  }, async () => {
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const mobileSettingsLink = wrapper.get(
      '.dropdown_panel [data-action-log="settings.open"]',
    );

    expect(mobileSettingsLink.attributes("href")).toContain(
      PATHS.SETTINGS.ROOT,
    );
    expect(mobileSettingsLink.text()).toContain("Settings");
    expect(mobileSettingsLink.findComponent(UiIcon).props("icon")).toBe(
      "settings",
    );

    isDesktop.value = true;
    isMobile.value = false;
    await wrapper.vm.$nextTick();

    const desktopSettingsLink = wrapper.get(
      '.desktop_controls [data-action-log="settings.open"]',
    );

    expect(desktopSettingsLink.attributes("href")).toContain(
      PATHS.SETTINGS.ROOT,
    );
    expect(desktopSettingsLink.findComponent(UiIcon).props("icon")).toBe(
      "settings",
    );
  });

  it("shows a compact language selector before settings on desktop", {
    tags: [
      "settings",
    ],
  }, async () => {
    isDesktop.value = true;
    isMobile.value = false;
    const wrapper = await mountApp();
    const select = wrapper.getComponent(UiSelect);
    const settingsLink = wrapper.get(
      '.desktop_controls [data-action-log="settings.open"]',
    );

    expect(select.props()).toMatchObject({
      fitContent: true,
      interactiveBackground: true,
      noBackground: true,
      noBorder: true,
      icon: {
        icon: "language",
      },
      label: "Select language",
      listboxAlign: "right",
      modelValue: {
        id: "en",
        name: "English",
      },
      options: [
        {
          id: "en",
          name: "English",
        },
        {
          id: "ru",
          name: "Русский",
        },
      ],
    });
    expect(select.element.nextElementSibling).toBe(settingsLink.element);
  });

  it("logs a desktop language change without putting the locale in the target", {
    tags: [
      "settings",
    ],
  }, async () => {
    isDesktop.value = true;
    isMobile.value = false;
    const loggerAddMock = vi.fn();
    const previousActionLogger = globalThis.betterActionLogger;
    globalThis.betterActionLogger = {
      add: loggerAddMock,
      disable: vi.fn(),
      enable: vi.fn(),
      getActions: () => [],
      isEnabled: () => false,
    };
    const wrapper = await mountApp();

    wrapper.getComponent(UiSelect).vm.$emit("selected", {
      id: "ru",
      name: "Русский",
    });

    await vi.waitFor(() => expect(setLocaleMock).toHaveBeenCalledWith("ru"));
    expect(loggerAddMock).toHaveBeenCalledWith("language.change");
    expect(loggerAddMock).not.toHaveBeenCalledWith(
      expect.stringContaining("ru"),
    );

    if (previousActionLogger) {
      globalThis.betterActionLogger = previousActionLogger;
    } else {
      Reflect.deleteProperty(globalThis, "betterActionLogger");
    }
  });

  it("opens and resets the mobile language view", {
    tags: [
      "settings",
    ],
  }, async () => {
    const wrapper = await mountApp();
    const menuTrigger = wrapper.get('[data-action-log="app.menu.toggle"]');
    await menuTrigger.trigger("click");
    const languageTrigger = wrapper.get('[data-action-log="language.open"]');

    expect(languageTrigger.text()).toContain("Language · English");
    expect(languageTrigger.findComponent(UiIcon).props("icon")).toBe(
      "language",
    );

    await languageTrigger.trigger("click");

    const languageButtons = wrapper
      .findAllComponents(UiButton)
      .filter((button) =>
        [
          "English",
          "Русский",
        ].includes(button.text().trim()),
      );
    const englishButton = languageButtons.find(
      (button) => button.text().trim() === "English",
    );
    const russianButton = languageButtons.find(
      (button) => button.text().trim() === "Русский",
    );

    expect(languageButtons).toHaveLength(2);
    expect(englishButton?.attributes("aria-pressed")).toBe("true");
    expect(englishButton?.attributes("data-action-log")).toBeUndefined();
    expect(englishButton?.findComponent(UiIcon).props("icon")).toBe("check");
    expect(russianButton?.attributes("data-action-log")).toBe(
      "language.change",
    );
    expect(russianButton?.findComponent(UiIcon).exists()).toBe(false);

    await wrapper.get('[data-action-log="language.back"]').trigger("click");
    expect(wrapper.find('[data-action-log="language.open"]').exists()).toBe(
      true,
    );

    await wrapper.get('[data-action-log="language.open"]').trigger("click");
    await menuTrigger.trigger("click");
    await menuTrigger.trigger("click");

    expect(wrapper.find('[data-action-log="language.open"]').exists()).toBe(
      true,
    );
    expect(wrapper.find('[data-action-log="language.back"]').exists()).toBe(
      false,
    );
  });

  it("switches locale once and closes the mobile menu after success", {
    tags: [
      "settings",
    ],
  }, async () => {
    let resolveLocaleChange: (() => void) | undefined;
    setLocaleMock.mockImplementation(
      (nextLocale: string) =>
        new Promise<void>((resolve) => {
          resolveLocaleChange = () => {
            locale.value = nextLocale;
            resolve();
          };
        }),
    );
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="language.open"]').trigger("click");
    const russianButton = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.text().trim() === "Русский");

    expect(russianButton).toBeDefined();
    await russianButton?.trigger("click");

    expect(setLocaleMock).toHaveBeenCalledOnce();
    expect(setLocaleMock).toHaveBeenCalledWith("ru");
    expect(russianButton?.attributes("aria-busy")).toBe("true");

    await russianButton?.trigger("click");
    expect(setLocaleMock).toHaveBeenCalledOnce();

    resolveLocaleChange?.();
    await vi.waitFor(() =>
      expect(wrapper.find(".dropdown_panel").exists()).toBe(false),
    );
  });

  it("links an authenticated user to their profile", {
    tags: [
      "auth",
    ],
  }, async () => {
    user.value = {
      id: "user-id",
      username: "tester",
    };
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const userLink = wrapper.get(".dropdown_panel a:has(.user_name)");

    expect(userLink.attributes("href")).toContain("/profile");
    expect(userLink.text()).toContain("tester");
    expect(userLink.find(".user_name").text()).toBe("tester");

    await userLink.trigger("click");

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
  });

  it("logs an authenticated user out from the end of the mobile menu", {
    tags: [
      "auth",
    ],
  }, async () => {
    logoutMock.mockReturnValue(new Promise(() => undefined));
    user.value = {
      id: "user-id",
      username: "tester",
    };
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const logoutButton = wrapper.get('[data-action-log="auth.logout"]');
    const menuPanel = logoutButton.element.parentElement;

    expect(menuPanel?.lastElementChild).toBe(logoutButton.element);
    expect(logoutButton.findComponent(UiIcon).props()).toMatchObject({
      icon: "log_out",
      palette: "red",
    });
    expect(
      logoutButton.element.previousElementSibling?.classList.contains(
        "ui_divider",
      ),
    ).toBe(true);

    await logoutButton.trigger("click");

    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);

    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const pendingLogoutButton = wrapper.get('[data-action-log="auth.logout"]');
    await pendingLogoutButton.trigger("click");

    expect(logoutMock).toHaveBeenCalledOnce();
    expect(pendingLogoutButton.attributes("aria-busy")).toBe("true");
  });

  it("does not offer logout to an anonymous visitor", {
    tags: [
      "auth",
    ],
  }, async () => {
    user.value = null;
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");

    expect(wrapper.find('[data-action-log="auth.logout"]').exists()).toBe(
      false,
    );
  });

  it("resets the logout state after logout finishes", {
    tags: [
      "auth",
    ],
  }, async () => {
    logoutMock.mockResolvedValue(undefined);
    user.value = {
      id: "user-id",
      username: "tester",
    };
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    await wrapper.get('[data-action-log="auth.logout"]').trigger("click");
    await wrapper.vm.$nextTick();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");

    const logoutButton = wrapper.get('[data-action-log="auth.logout"]');

    expect(logoutButton.attributes("aria-busy")).toBe("false");
    expect(logoutButton.findComponent(UiIcon).props("icon")).toBe("log_out");
  });

  it("shows the error report form in the header dropdown while logging is enabled", {
    tags: [
      "error-reports",
    ],
  }, async () => {
    sessionStorage.clear();
    const wrapper = await mountApp();
    const actionLoggerStore = useActionLoggerStore();
    actionLoggerStore.disable();
    const menuTrigger = wrapper.get('[data-action-log="app.menu.toggle"]');
    await menuTrigger.trigger("click");
    await wrapper.vm.$nextTick();
    const panelId = menuTrigger.attributes("aria-controls");

    expect(wrapper.find('[data-action-log="errorReport.open"]').exists()).toBe(
      false,
    );

    actionLoggerStore.enable();
    await wrapper.vm.$nextTick();

    await wrapper
      .get(`#${panelId} [data-action-log="errorReport.open"]`)
      .trigger("click");

    expect(menuTrigger.attributes("aria-expanded")).toBe("true");
    expect(wrapper.findComponent(AppHeaderControls).exists()).toBe(true);
    expect(wrapper.findComponent(ErrorReportForm).exists()).toBe(true);
    expect(wrapper.findComponent(UiDivider).exists()).toBe(true);
    expect(
      wrapper
        .get('[data-action-log="errorReport.back"]')
        .findComponent(UiIcon)
        .props("icon"),
    ).toBe("arrow_back");

    await menuTrigger.trigger("click");
    await menuTrigger.trigger("click");

    expect(wrapper.findComponent(ErrorReportForm).exists()).toBe(false);

    await wrapper
      .get(`#${panelId} [data-action-log="errorReport.open"]`)
      .trigger("click");
    await wrapper.get("textarea").setValue("Preserved draft");
    await wrapper.get('[data-action-log="errorReport.back"]').trigger("click");

    expect(wrapper.findComponent(ErrorReportForm).exists()).toBe(false);

    await wrapper
      .get(`#${panelId} [data-action-log="errorReport.open"]`)
      .trigger("click");

    expect(wrapper.get("textarea").element.value).toBe("Preserved draft");
    actionLoggerStore.disable();
    await wrapper.vm.$nextTick();

    expect(wrapper.find('[data-action-log="language.open"]').exists()).toBe(
      true,
    );
    expect(wrapper.findComponent(ErrorReportForm).exists()).toBe(false);
  });

  it("shows profile and error report controls in a row on desktop", {
    tags: [
      "error-reports",
    ],
  }, async () => {
    sessionStorage.clear();
    isDesktop.value = true;
    isMobile.value = false;
    user.value = {
      id: "user-id",
      username: "tester",
    };
    const wrapper = await mountApp();
    const actionLoggerStore = useActionLoggerStore();
    actionLoggerStore.enable();
    await wrapper.vm.$nextTick();

    expect(wrapper.get(".desktop_controls").text()).toContain("tester");

    const reportTrigger = wrapper.get(
      '.desktop_controls [data-action-log="errorReport.open"]',
    );

    await reportTrigger.trigger("click");

    expect(reportTrigger.attributes("data-action-log")).toBeUndefined();

    await reportTrigger.trigger("click");

    expect(reportTrigger.attributes("data-action-log")).toBe(
      "errorReport.open",
    );

    await reportTrigger.trigger("click");

    expect(wrapper.findComponent(ErrorReportForm).exists()).toBe(true);
    expect(wrapper.find('[data-action-log="auth.logout"]').exists()).toBe(
      false,
    );
    actionLoggerStore.disable();
  });

  it("renders the mobile menu only outside the desktop breakpoint", async () => {
    isDesktop.value = true;
    isMobile.value = false;
    const wrapper = await mountApp();

    expect(wrapper.find(".desktop_controls").exists()).toBe(true);
    expect(wrapper.find('[data-action-log="app.menu.toggle"]').exists()).toBe(
      false,
    );
  });
  it("provides neutral for anonymous sessions even when colored settings exist", {
    tags: [
      "settings",
    ],
  }, async () => {
    const store = useUserSettingsStore(useNuxtApp().$pinia);
    store.settings = {
      ...DEFAULT_USER_SETTINGS,
      themePalette: "forest",
    };
    store.isLoaded = true;
    const wrapper = await mountThemeApp();
    expect(wrapper.get("output").text()).toBe("neutral");
    expect(settingsRequestMock).not.toHaveBeenCalled();
  });

  it("reuses loaded settings and reacts to changes and sign-out", {
    tags: [
      "settings",
      "auth",
    ],
  }, async () => {
    loggedIn.value = true;
    const store = useUserSettingsStore(useNuxtApp().$pinia);
    store.settings = {
      ...DEFAULT_USER_SETTINGS,
      themePalette: "forest",
    };
    store.isLoaded = true;
    const wrapper = await mountThemeApp();
    expect(wrapper.get("output").text()).toBe("forest");
    expect(settingsRequestMock).not.toHaveBeenCalled();
    store.settings = {
      ...store.settings,
      themePalette: "random",
    };
    await flushPromises();
    expect(wrapper.get("output").text()).toBe(
      useThemePaletteStore(useNuxtApp().$pinia).randomPalette,
    );
    loggedIn.value = false;
    await flushPromises();
    expect(wrapper.get("output").text()).toBe("neutral");
    expect(store.settings.themePalette).toBe("neutral");
    expect(store.isLoaded).toBe(false);
  });

  it("updates the provided palette after another tab invalidates saved settings", {
    tags: [
      "settings",
    ],
  }, async () => {
    loggedIn.value = true;
    user.value = {
      id: "user-id",
      username: "tester",
    };
    const nuxtApp = useNuxtApp();
    const store = useUserSettingsStore(nuxtApp.$pinia);
    store.settings = {
      ...DEFAULT_USER_SETTINGS,
      themePalette: "blue",
    };
    store.isLoaded = true;
    const wrapper = await mountThemeApp();
    expect(wrapper.get("output").text()).toBe("blue");
    const scope = effectScope();
    try {
      scope.run(() => nuxtApp.runWithContext(() => paletteSyncPlugin(nuxtApp)));
      settingsRequestMock.mockResolvedValue({
        ok: true,
        data: {
          ...DEFAULT_USER_SETTINGS,
          themePalette: "forest",
        },
      });
      broadcastData.value = {
        type: "themePalette.updated",
        userId: "user-id",
      };
      await flushPromises();

      expect(wrapper.get("output").text()).toBe("forest");
      expect(settingsRequestMock).toHaveBeenCalledExactlyOnceWith(
        "/api/users/me/settings",
        {},
      );
      expect(store.isLoaded).toBe(true);
    } finally {
      scope.stop();
    }
  });

  it("loads the authenticated preference before rendering its consumers", {
    tags: [
      "settings",
    ],
  }, async () => {
    loggedIn.value = true;
    settingsRequestMock.mockResolvedValue({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "red",
      },
    });
    const wrapper = await mountThemeApp();
    expect(wrapper.get("output").text()).toBe("red");
    expect(settingsRequestMock).toHaveBeenCalledOnce();
  });

  it("releases the shell's session watcher when unmounted", {
    tags: [
      "settings",
    ],
  }, async () => {
    const wrapper = await mountThemeApp();
    expect(wrapper.get("output").text()).toBe("neutral");
    wrapper.unmount();

    loggedIn.value = true;
    await flushPromises();

    expect(settingsRequestMock).not.toHaveBeenCalled();
  });

  it("keeps neutral after a settings failure and adopts a successful retry", {
    tags: [
      "settings",
    ],
  }, async () => {
    loggedIn.value = true;
    settingsRequestMock.mockResolvedValueOnce({
      ok: false,
      error: {
        code: 500,
        message: "Failed",
      },
    });
    const wrapper = await mountThemeApp();
    expect(wrapper.get("output").text()).toBe("neutral");
    settingsRequestMock.mockResolvedValueOnce({
      ok: true,
      data: {
        ...DEFAULT_USER_SETTINGS,
        themePalette: "blue",
      },
    });
    await useUserSettingsStore(useNuxtApp().$pinia).fetchSettings();
    await flushPromises();
    expect(wrapper.get("output").text()).toBe("blue");
  });

  it("themes mobile menu links while keeping logout fixed red and transparent", {
    tags: [
      "auth",
      "settings",
    ],
  }, async () => {
    loggedIn.value = true;
    user.value = {
      id: "user-id",
      username: "tester",
    };
    const settings = useUserSettingsStore(useNuxtApp().$pinia);
    settings.settings = {
      ...DEFAULT_USER_SETTINGS,
      themePalette: "blue",
    };
    settings.isLoaded = true;
    const wrapper = await mountApp();
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const links = wrapper.findAllComponents(UiLinkButton);
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.props()).toMatchObject({
        useThematicPalette: true,
        noBackground: true,
      });
    }
    const logout = wrapper
      .findAllComponents(UiButton)
      .find((button) => button.attributes("data-action-log") === "auth.logout");
    expect(logout?.props()).toMatchObject({
      palette: "red",
      useThematicPalette: false,
      noBackground: true,
      noBorder: true,
    });
    expect(logout?.getComponent(UiIcon).props("palette")).toBe("red");
  });
});
