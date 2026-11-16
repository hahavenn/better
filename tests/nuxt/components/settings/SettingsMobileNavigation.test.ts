/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";

import SettingsMobileNavigation from "~/components/settings/SettingsMobileNavigation.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";

const { navigateToMock, route } = vi.hoisted(() => ({
  navigateToMock: vi.fn(),
  route: {
    hash: "",
    path: "/en/settings/account",
  },
}));

const loggerAddMock = vi.fn();
const previousActionLogger = globalThis.betterActionLogger;

mockNuxtImport("navigateTo", () => navigateToMock);
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
mockNuxtImport("useRoute", () => () => route);

function mountNavigation() {
  return mountSuspended(SettingsMobileNavigation, {
    attachTo: document.body,
    props: {
      navigationLabel: "Settings sections",
    },
  });
}

describe("SettingsMobileNavigation", () => {
  beforeEach(() => {
    navigateToMock.mockReset().mockResolvedValue(undefined);
    loggerAddMock.mockReset();
    route.hash = "";
    route.path = "/en/settings/account";
    globalThis.betterActionLogger = {
      add: loggerAddMock,
      disable: vi.fn(),
      enable: vi.fn(),
      getActions: () => [],
      isEnabled: () => false,
    };
  });

  afterEach(() => {
    document.body.innerHTML = "";
    vi.restoreAllMocks();

    if (previousActionLogger) {
      globalThis.betterActionLogger = previousActionLogger;
    } else {
      Reflect.deleteProperty(globalThis, "betterActionLogger");
    }
  });

  it("renders every section and subsection with the current locations", async () => {
    route.hash = "#change-password";
    const wrapper = await mountNavigation();
    const trigger = wrapper.get("button");

    expect(trigger.text()).toContain("Settings: Account");
    expect(trigger.attributes("aria-expanded")).toBe("false");

    await trigger.trigger("click");

    const navigation = wrapper.get('nav[aria-label="Settings sections"]');
    const sectionLinks = wrapper.findAllComponents(UiLinkButton);
    const subsectionLinks = navigation.findAll("ul ul a");

    expect(sectionLinks.map((link) => link.text())).toEqual([
      "Account",
      "Application",
      "Notifications",
    ]);
    expect(sectionLinks.map((link) => link.attributes("aria-current"))).toEqual(
      [
        "page",
        undefined,
        undefined,
      ],
    );
    expect(subsectionLinks.map((link) => link.text())).toEqual([
      "Change username",
      "Change password",
      "Delete account",
      "Animations",
      "Pop-up notifications",
    ]);
    expect(subsectionLinks.map((link) => link.attributes("href"))).toEqual([
      "/en/settings/account#change-username",
      "/en/settings/account#change-password",
      "/en/settings/account#delete-account",
      "/en/settings/application#animations",
      "/en/settings/notifications#pop-up-notifications",
    ]);
    expect(
      subsectionLinks.map((link) => link.attributes("aria-current")),
    ).toEqual([
      undefined,
      "location",
      undefined,
      undefined,
      undefined,
    ]);
    expect(trigger.attributes("aria-controls")).toBe(
      wrapper.get(".dropdown_panel").attributes("id"),
    );
    wrapper.unmount();
  });

  it("navigates to a section once, closes, and stays blocked while pending", async () => {
    let resolveNavigation: (() => void) | undefined;
    navigateToMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveNavigation = resolve;
      }),
    );
    const wrapper = await mountNavigation();

    await wrapper.get("button").trigger("click");
    const applicationLink = wrapper.findAllComponents(UiLinkButton)[1];
    if (!applicationLink) {
      throw new Error("Application settings link must be rendered");
    }
    const click = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });
    applicationLink.element.dispatchEvent(click);
    applicationLink.element.dispatchEvent(click);
    await nextTick();

    expect(navigateToMock).toHaveBeenCalledOnce();
    expect(navigateToMock).toHaveBeenCalledWith({
      path: "/en/settings/application",
    });
    expect(loggerAddMock).toHaveBeenCalledOnce();
    expect(loggerAddMock).toHaveBeenCalledWith("settings.section.open");
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(true);

    resolveNavigation?.();
    await vi.waitFor(() =>
      expect(wrapper.getComponent(UiButton).props("isLoading")).toBe(false),
    );
    wrapper.unmount();
  });

  it("navigates to a subsection and ignores its already active destination", async () => {
    const wrapper = await mountNavigation();

    await wrapper.get("button").trigger("click");
    const passwordLink = wrapper.findAll("ul ul a")[1];
    if (!passwordLink) {
      throw new Error("Password settings link must be rendered");
    }
    await passwordLink.trigger("click");

    expect(navigateToMock).toHaveBeenCalledWith({
      hash: "#change-password",
      path: "/en/settings/account",
    });
    expect(loggerAddMock).toHaveBeenCalledWith("settings.subsection.open");
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);

    route.hash = "#change-password";
    navigateToMock.mockClear();
    loggerAddMock.mockClear();
    await wrapper.get("button").trigger("click");
    await wrapper.findAll("ul ul a")[1]?.trigger("click");

    expect(navigateToMock).not.toHaveBeenCalled();
    expect(loggerAddMock).not.toHaveBeenCalled();
    expect(wrapper.find(".dropdown_panel").exists()).toBe(false);
    wrapper.unmount();
  });
});
