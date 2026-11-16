/**
 * Tests for settings.
 *
 * @module-tag settings
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import SettingsMobileNavigation from "~/components/settings/SettingsMobileNavigation.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiContainer from "~/components/ui/Container/UiContainer.vue";
import SettingsPage from "~/pages/settings.vue";

const { route } = vi.hoisted(() => ({
  route: {
    hash: "",
    path: "/en/settings/account",
  },
}));

mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
mockNuxtImport("useRoute", () => () => route);

describe("settings page", () => {
  beforeEach(() => {
    route.path = "/en/settings/account";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    route.hash = "";
  });

  it("renders all sections and marks the current section and subsection", async () => {
    route.hash = `#${SETTINGS_SECTIONS.account.subsections.password.id}`;
    const warnSpy = vi
      .spyOn(console, "warn")
      .mockImplementation(() => undefined);
    const wrapper = await mountSuspended(SettingsPage, {
      global: {
        stubs: {
          NuxtPage: true,
        },
      },
    });
    const links = wrapper.findAllComponents(UiLinkButton);
    const subsectionLinks = wrapper.findAll(
      '[data-action-log="settings.subsection.open"]',
    );
    const mobileNavigation = wrapper.getComponent(SettingsMobileNavigation);

    expect(links).toHaveLength(Object.values(SETTINGS_SECTIONS).length);
    expect(links.map((link) => link.text())).toEqual([
      "Account",
      "Application",
      "Notifications",
    ]);
    expect(links[0]?.attributes("aria-current")).toBe("page");
    expect(links[1]?.attributes("aria-current")).toBeUndefined();
    expect(subsectionLinks.map((link) => link.text())).toEqual([
      "Change username",
      "Change password",
      "Delete account",
    ]);
    expect(subsectionLinks.map((link) => link.attributes("href"))).toEqual([
      "/en/settings/account#change-username",
      "/en/settings/account#change-password",
      "/en/settings/account#delete-account",
    ]);
    expect(subsectionLinks[0]?.attributes("aria-current")).toBeUndefined();
    expect(subsectionLinks[1]?.attributes("aria-current")).toBe("location");
    expect(subsectionLinks[2]?.attributes("aria-current")).toBeUndefined();
    expect(mobileNavigation.props("navigationLabel")).toBe("Settings sections");
    expect(warnSpy.mock.calls.flat().join(" ")).not.toContain(
      "settings.sections",
    );
  });

  it("shows the container loading state while user settings are saving", async () => {
    const wrapper = await mountSuspended(SettingsPage, {
      global: {
        stubs: {
          NuxtPage: true,
        },
      },
    });
    const userSettingsStore = useUserSettingsStore();
    const container = wrapper.getComponent(UiContainer);

    expect(container.props("isLoading")).toBe(false);

    userSettingsStore.isSaving = true;
    await wrapper.vm.$nextTick();

    expect(container.props("isLoading")).toBe(true);
    expect(container.attributes("aria-busy")).toBe("true");
    expect(container.get(".content").attributes()).toHaveProperty("inert");

    userSettingsStore.isSaving = false;
  });
});
