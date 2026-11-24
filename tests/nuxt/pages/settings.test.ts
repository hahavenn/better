/**
 * Tests for settings page orchestration.
 *
 * @module-tag settings
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import SettingsNavigation from "~/components/settings/SettingsNavigation.vue";
import UiNavigationTrigger from "~/components/ui/Navigation/UiNavigationTrigger.vue";
import UiSidebarLayout from "~/components/ui/SidebarLayout/UiSidebarLayout.vue";
import SettingsPage from "~/pages/settings.vue";

const { navigateToMock, route } = vi.hoisted(() => ({
  navigateToMock: vi.fn(),
  route: {
    hash: "",
    matched: [],
    path: "/en/settings/account",
    get fullPath(): string {
      return `${this.path}${this.hash}`;
    },
  },
}));
const routeState = reactive(route);
const loggerAddMock = vi.fn();
const previousActionLogger = globalThis.betterActionLogger;

mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
mockNuxtImport("useRoute", () => () => routeState);
mockNuxtImport("navigateTo", () => navigateToMock);
enableAutoUnmount(afterEach);

function mountSettings() {
  return mountSuspended(SettingsPage, {
    attachTo: document.body,
    global: {
      stubs: {
        NuxtPage: true,
      },
    },
  });
}

describe("settings page", () => {
  beforeEach(() => {
    routeState.hash = "";
    routeState.path = "/en/settings/account";
    navigateToMock.mockReset().mockResolvedValue(undefined);
    loggerAddMock.mockReset();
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
    useUserSettingsStore().isSaving = false;
    if (previousActionLogger) {
      globalThis.betterActionLogger = previousActionLogger;
    } else {
      Reflect.deleteProperty(globalThis, "betterActionLogger");
    }
  });

  it("composes the layout, common navigation and localized current-section trigger", async () => {
    const wrapper = await mountSettings();

    expect(wrapper.findComponent(UiSidebarLayout).exists()).toBe(true);
    expect(
      wrapper.getComponent(SettingsNavigation).props("navigationLabel"),
    ).toBe("Settings sections");
    const trigger = wrapper.getComponent(UiNavigationTrigger);
    expect(trigger.props("icon")).toEqual({
      icon: "manage_accounts",
    });
    expect(trigger.props("panelId")).toBe(
      wrapper.get("button").attributes("aria-controls"),
    );
    expect(trigger.props("open")).toBe(false);
    expect(wrapper.get("button").text()).toContain("Settings: Account");
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("false");
    expect(wrapper.findAll("h1").map((heading) => heading.text())).toEqual([
      "Settings",
      "Settings",
    ]);

    routeState.path = "/en/settings/application";
    await flushPromises();
    expect(wrapper.get("button").text()).toContain("Settings: Application");
    expect(trigger.props("icon")).toEqual({
      icon: "settings_applications",
    });
  });

  it("forwards the settings saving state to the layout", async () => {
    const wrapper = await mountSettings();
    const layout = wrapper.getComponent(UiSidebarLayout);
    expect(layout.props("isLoading")).toBe(false);

    useUserSettingsStore().isSaving = true;
    await flushPromises();
    expect(layout.props("isLoading")).toBe(true);
  });

  it("closes mobile navigation, ignores repeats and releases busy state after its content unmounts", async () => {
    let resolveNavigation: (() => void) | undefined;
    navigateToMock.mockReturnValue(
      new Promise<void>((resolve) => {
        resolveNavigation = resolve;
      }),
    );
    const wrapper = await mountSettings();
    await wrapper.get("button").trigger("click");
    const navigation = wrapper.findAllComponents(SettingsNavigation)[0];
    if (!navigation) {
      throw new Error("Mobile navigation must exist");
    }
    navigation.vm.$emit("navigate", "/en/settings/application");
    navigation.vm.$emit("navigate", "/en/settings/notifications");
    await flushPromises();

    expect(navigateToMock).toHaveBeenCalledOnce();
    expect(navigateToMock).toHaveBeenCalledWith("/en/settings/application");
    expect(loggerAddMock).toHaveBeenCalledExactlyOnceWith(
      "settings.section.open",
    );
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("false");
    expect(wrapper.findAllComponents(SettingsNavigation)).toHaveLength(1);
    expect(wrapper.getComponent(UiNavigationTrigger).props("isLoading")).toBe(
      true,
    );

    resolveNavigation?.();
    await flushPromises();
    expect(wrapper.getComponent(UiNavigationTrigger).props("isLoading")).toBe(
      false,
    );
    await wrapper.get("button").trigger("click");
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("true");
  });

  it("closes a current destination without navigating or logging", async () => {
    routeState.hash = "#change-password";
    const wrapper = await mountSettings();
    await wrapper.get("button").trigger("click");
    wrapper.findAllComponents(SettingsNavigation)[0]?.vm.$emit("navigate", {
      hash: "#change-password",
      path: routeState.path,
    });
    await flushPromises();

    expect(navigateToMock).not.toHaveBeenCalled();
    expect(loggerAddMock).not.toHaveBeenCalled();
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("false");
  });

  it("preserves subsection hashes and restores controls after an aborted transition", async () => {
    navigateToMock.mockResolvedValue(false);
    const wrapper = await mountSettings();
    wrapper.getComponent(SettingsNavigation).vm.$emit("navigate", {
      hash: "#change-password",
      path: routeState.path,
    });
    await flushPromises();

    expect(navigateToMock).toHaveBeenCalledWith({
      hash: "#change-password",
      path: "/en/settings/account",
    });
    expect(loggerAddMock).toHaveBeenCalledExactlyOnceWith(
      "settings.subsection.open",
    );
    expect(wrapper.getComponent(UiNavigationTrigger).props("isLoading")).toBe(
      false,
    );
    expect(wrapper.getComponent(SettingsNavigation).props("isNavigating")).toBe(
      false,
    );
  });
  it("restores navigation controls after a rejected transition", async () => {
    const failure = new Error("Navigation failed");
    const handleError = vi.fn();
    navigateToMock.mockRejectedValue(failure);
    const wrapper = await mountSuspended(SettingsPage, {
      attachTo: document.body,
      global: {
        stubs: {
          NuxtPage: true,
        },
        config: {
          errorHandler: handleError,
        },
      },
    });
    await wrapper.get("button").trigger("click");
    wrapper
      .findAllComponents(SettingsNavigation)[0]
      ?.vm.$emit("navigate", "/en/settings/application");
    await flushPromises();

    expect(handleError).toHaveBeenCalledWith(
      failure,
      expect.anything(),
      expect.any(String),
    );
    expect(wrapper.getComponent(UiNavigationTrigger).props("isLoading")).toBe(
      false,
    );
    expect(wrapper.getComponent(SettingsNavigation).props("isNavigating")).toBe(
      false,
    );
    await wrapper.get("button").trigger("click");
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("true");
  });
});
