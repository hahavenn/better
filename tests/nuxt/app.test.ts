import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import PATHS from "~/constants/app/paths";

import useActionLoggerStore from "~/stores/actionLogger/index.js";

import App from "~/app.vue";
import AppHeader from "~/components/AppHeader.vue";
import AppHeaderControls from "~/components/AppHeaderControls.vue";
import AppShell from "~/components/AppShell.vue";
import ErrorReportForm from "~/components/errorReports/ErrorReportForm.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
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
  isDesktop,
  isMobile,
  isPageLoading,
  pageScrollY,
  isTablet,
  locale,
  locales,
  loggedIn,
  logoutMock,
  ready,
  session,
  setLocaleMock,
  user,
} = vi.hoisted(() => ({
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
  loggedIn: {
    __v_isRef: true,
    value: false,
  },
  logoutMock: vi.fn(),
  ready: {
    __v_isRef: true,
    value: true,
  },
  session: {
    __v_isRef: true,
    value: {},
  },
  setLocaleMock: vi.fn(),
  user: {
    __v_isRef: true,
    value: null as {
      id: string;
      username: string;
    } | null,
  },
}));

mockNuxtImport("useI18n", () => () => ({
  finalizePendingLocaleChange: vi.fn(),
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

describe("app", () => {
  beforeEach(() => {
    isDesktop.value = false;
    isMobile.value = true;
    isPageLoading.value = false;
    pageScrollY.value = 0;
    isTablet.value = false;
    locale.value = "en";
    logoutMock.mockReset();
    setLocaleMock.mockReset();
    setLocaleMock.mockImplementation((nextLocale: string) => {
      locale.value = nextLocale;

      return Promise.resolve();
    });
    loggedIn.value = false;
    user.value = null;
  });

  it("outlines the header while the page is loading", async () => {
    isPageLoading.value = true;
    const wrapper = await mountSuspended(App);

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

  it("adds a header border after the page is scrolled", async () => {
    const initialWrapper = await mountSuspended(App);

    expect(
      initialWrapper
        .getComponent({
          name: "UiContainer",
        })
        .props("withBorder"),
    ).toBe(false);

    initialWrapper.unmount();
    pageScrollY.value = 1;
    const scrolledWrapper = await mountSuspended(App);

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
    const wrapper = await mountSuspended(App);
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const userLink = wrapper.get(".user_link");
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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);
    const select = wrapper.getComponent(UiSelect);
    const settingsLink = wrapper.get(
      '.desktop_controls [data-action-log="settings.open"]',
    );

    expect(select.props()).toMatchObject({
      fitContent: true,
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
    const wrapper = await mountSuspended(App);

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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const userLink = wrapper.get(".user_link");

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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);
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
    const wrapper = await mountSuspended(App);

    expect(wrapper.find(".desktop_controls").exists()).toBe(true);
    expect(wrapper.find('[data-action-log="app.menu.toggle"]').exists()).toBe(
      false,
    );
  });
});
