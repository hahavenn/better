/**
 * Tests for settings navigation content.
 *
 * @module-tag settings
 */
import { mockNuxtImport, mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SettingsNavigation from "~/components/settings/SettingsNavigation.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiNavigation from "~/components/ui/Navigation/UiNavigation.vue";

const { route } = vi.hoisted(() => ({
  route: {
    hash: "",
    matched: [],
    path: "/en/settings/account",
  },
}));
mockNuxtImport("useLocalePath", () => () => (path: string) => `/en${path}`);
mockNuxtImport("useRoute", () => () => route);
enableAutoUnmount(afterEach);

function mountNavigation() {
  return mountSuspended(SettingsNavigation, {
    props: {
      navigationLabel: "Settings sections",
    },
  });
}

describe("SettingsNavigation", () => {
  beforeEach(() => {
    route.hash = "";
    route.path = "/en/settings/account";
  });

  it("renders all sections and subsections with localized links and current locations", async () => {
    route.hash = "#change-password";
    const wrapper = await mountNavigation();
    const sectionLinks = wrapper.findAllComponents(UiLinkButton);
    const subsectionLinks = wrapper.findAll("ul ul a");

    expect(wrapper.get("nav").attributes("aria-label")).toBe(
      "Settings sections",
    );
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
      "Date and time",
      "Theme color",
      "Uploads",
      "Pop-up notifications",
    ]);
    expect(subsectionLinks.map((link) => link.attributes("href"))).toEqual([
      "/en/settings/account#change-username",
      "/en/settings/account#change-password",
      "/en/settings/account#delete-account",
      "/en/settings/application#animations",
      "/en/settings/application#date-time",
      "/en/settings/application#theme-color",
      "/en/settings/application#uploads",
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
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("emits section and subsection destinations without owning the transition", async () => {
    const wrapper = await mountNavigation();
    await wrapper.findAllComponents(UiLinkButton)[1]?.trigger("click");
    await wrapper.findAll("ul ul a")[1]?.trigger("click");

    expect(wrapper.emitted("navigate")).toEqual([
      [
        "/en/settings/application",
      ],
      [
        {
          hash: "#change-password",
          path: "/en/settings/account",
        },
      ],
    ]);
  });

  it("passes parent-owned busy state and its accessible label to the shared navigation", async () => {
    const wrapper = await mountNavigation();
    const navigation = wrapper.getComponent(UiNavigation);
    expect(navigation.props("label")).toBe("Settings sections");
    expect(navigation.props("isNavigating")).toBe(false);
    await wrapper.setProps({
      isNavigating: true,
    });
    expect(navigation.props("isNavigating")).toBe(true);
  });
});
