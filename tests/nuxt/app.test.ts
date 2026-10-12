import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LINKS from "~/constants/app/links.js";
import PATHS from "~/constants/app/paths";

import useActionLoggerStore from "~/stores/actionLogger/index.js";

import App from "~/app.vue";
import AppHeaderControls from "~/components/AppHeaderControls.vue";
import ErrorReportForm from "~/components/errorReports/ErrorReportForm.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";

const {
  isDesktop,
  isMobile,
  isPageLoading,
  pageScrollY,
  isTablet,
  loggedIn,
  logoutMock,
  ready,
  session,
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
  user: {
    __v_isRef: true,
    value: null as {
      id: string;
      username: string;
    } | null,
  },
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
    logoutMock.mockReset();
    loggedIn.value = false;
    user.value = null;
  });

  it("outlines the header while the page is loading", async () => {
    isPageLoading.value = true;
    const wrapper = await mountSuspended(App);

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

  it("links an anonymous visitor to authorization", async () => {
    user.value = null;
    const wrapper = await mountSuspended(App);
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");
    const userLink = wrapper.get(".user_link");

    expect(userLink.attributes("href")).toContain("/auth");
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

    expect(mobileDocumentationLink.attributes("href")).toBe(
      LINKS.DOCUMENTATION,
    );
    expect(mobileDocumentationLink.attributes("rel")).toBe(
      "noopener noreferrer",
    );
    expect(mobileDocumentationLink.attributes("target")).toBe("_blank");
    expect(mobileDocumentationLink.text()).toContain("Documentation");
    expect(mobileDocumentationLink.findComponent(UiIcon).props("icon")).toBe(
      "link",
    );

    isDesktop.value = true;
    isMobile.value = false;
    await wrapper.vm.$nextTick();

    const desktopDocumentationLink = wrapper.get(
      '.desktop_controls [data-action-log="documentation.open"]',
    );

    expect(desktopDocumentationLink.attributes("href")).toBe(
      LINKS.DOCUMENTATION,
    );
    expect(desktopDocumentationLink.attributes("rel")).toBe(
      "noopener noreferrer",
    );
    expect(desktopDocumentationLink.attributes("target")).toBe("_blank");
    expect(desktopDocumentationLink.findComponent(UiIcon).props("icon")).toBe(
      "link",
    );
  });

  it("links to settings from mobile and desktop header controls", async () => {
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

  it("links an authenticated user to their profile", async () => {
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

  it("logs an authenticated user out from the end of the mobile menu", async () => {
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

  it("does not offer logout to an anonymous visitor", async () => {
    user.value = null;
    const wrapper = await mountSuspended(App);
    await wrapper.get('[data-action-log="app.menu.toggle"]').trigger("click");

    expect(wrapper.find('[data-action-log="auth.logout"]').exists()).toBe(
      false,
    );
  });

  it("resets the logout state after logout finishes", async () => {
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

  it("shows the error report form in the header dropdown while logging is enabled", async () => {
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
  });

  it("shows profile and error report controls in a row on desktop", async () => {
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

    await wrapper
      .get('.desktop_controls [data-action-log="errorReport.open"]')
      .trigger("click");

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
