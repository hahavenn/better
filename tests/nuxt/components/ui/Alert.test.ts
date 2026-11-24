import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

describe("UiAlert", () => {
  it("renders an informational block by default", async () => {
    const wrapper = await mountSuspended(UiAlert, {
      slots: {
        default: "Useful information",
      },
    });

    expect(wrapper.get(".ui_alert").attributes("role")).toBe("status");
    expect(wrapper.get(".surface").element.tagName).toBe("DIV");
    expect(wrapper.get(".content").text()).toBe("Useful information");
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      icon: "info",
      palette: "cyan",
    });
  });

  it.each([
    [
      "success",
      "check_circle",
      "green",
      "status",
    ],
    [
      "warning",
      "warning",
      "amber",
      "status",
    ],
    [
      "error",
      "error",
      "red",
      "alert",
    ],
  ] as const)(
    "maps the %s type to its icon, palette and role",
    async (type, icon, palette, role) => {
      const wrapper = await mountSuspended(UiAlert, {
        props: {
          type,
        },
        slots: {
          default: type,
        },
      });

      expect(wrapper.get(".ui_alert").attributes("role")).toBe(role);
      expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
        icon,
        palette,
      });
    },
  );

  it("renders the complete surface as an internal link", async () => {
    const wrapper = await mountSuspended(UiAlert, {
      props: {
        to: "/settings/account",
      },
      slots: {
        default: "Account settings",
      },
    });

    expect(wrapper.get("a.surface").attributes("href")).toBe(
      "/settings/account",
    );
  });

  it("renders the complete surface as an external link", async () => {
    const wrapper = await mountSuspended(UiAlert, {
      props: {
        href: "https://example.com/help",
      },
      slots: {
        default: "Help",
      },
    });

    expect(wrapper.get("a.surface").attributes("href")).toBe(
      "https://example.com/help",
    );
  });

  it("allows a nested link in block mode", async () => {
    const wrapper = await mountSuspended(UiAlert, {
      slots: {
        default: '<a href="/details">Details</a>',
      },
    });

    expect(wrapper.get(".surface").element.tagName).toBe("DIV");
    expect(wrapper.get("a").attributes("href")).toBe("/details");
  });
  it("keeps semantic icons and nested content under an unrelated theme", async () => {
    const theme = themePalette("violet");
    const wrapper = await mountSuspended(UiAlert, {
      global: {
        provide: theme.provide,
      },
      props: {
        type: "success",
      },
      slots: {
        default: "<strong>Saved</strong>",
      },
    });
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("green");
    theme.palette.value = "red";
    await wrapper.vm.$nextTick();
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("green");
    expect(wrapper.get("strong").text()).toBe("Saved");
    expect(wrapper.attributes("role")).toBe("status");
    wrapper.unmount();
  });
});
