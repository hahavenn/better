import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiNavigationTrigger from "~/components/ui/Navigation/UiNavigationTrigger.vue";

enableAutoUnmount(afterEach);

describe("UiNavigationTrigger", () => {
  it("renders a labelled native button and reflects controlled expansion", async () => {
    const wrapper = await mountSuspended(UiNavigationTrigger, {
      props: {
        open: false,
        panelId: "contents-panel",
      },
      slots: {
        default: () => "Page contents",
      },
    });
    const button = wrapper.get("button");
    expect(button.text()).toBe("Page contents");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes("aria-controls")).toBe("contents-panel");
    expect(button.attributes("aria-expanded")).toBe("false");
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("expand");
    await button.trigger("click");
    expect(button.attributes("aria-expanded")).toBe("false");
    await wrapper.setProps({
      open: true,
      panelId: "other-panel",
    });
    expect(button.attributes("aria-expanded")).toBe("true");
    expect(button.attributes("aria-controls")).toBe("other-panel");
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("collapse");
  });

  it("forwards native clicks and consumer attributes to the button", async () => {
    const onClick = vi.fn();
    const wrapper = await mountSuspended(UiNavigationTrigger, {
      props: {
        open: false,
        panelId: "contents-panel",
      },
      attrs: {
        onClick,
        "aria-label": "Choose section",
      },
      slots: {
        default: () => "Overview",
      },
    });
    const button = wrapper.get("button");
    expect(button.attributes("aria-label")).toBe("Choose section");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledOnce();
    expect(onClick).toHaveBeenCalledWith(expect.any(MouseEvent));
  });

  it("replaces the optional icon with busy feedback and blocks activation until ready", async () => {
    const onClick = vi.fn();
    const wrapper = await mountSuspended(UiNavigationTrigger, {
      props: {
        open: true,
        panelId: "contents-panel",
        icon: {
          icon: "account_circle",
        },
      },
      attrs: {
        onClick,
      },
      slots: {
        default: () => "Overview",
      },
    });
    expect(
      wrapper.findAllComponents(UiIcon).map((icon) => icon.props("icon")),
    ).toEqual([
      "account_circle",
      "collapse",
    ]);
    await wrapper.setProps({
      isLoading: true,
    });
    const button = wrapper.get("button");
    expect(button.attributes()).toHaveProperty("disabled");
    expect(button.attributes("aria-busy")).toBe("true");
    expect(button.text()).toBe("Overview");
    expect(
      wrapper.findAllComponents(UiIcon).map((icon) => icon.props("icon")),
    ).toEqual([
      "progress_activity",
    ]);
    await button.trigger("click");
    expect(onClick).not.toHaveBeenCalled();
    await wrapper.setProps({
      isLoading: false,
    });
    expect(button.attributes()).not.toHaveProperty("disabled");
    await button.trigger("click");
    expect(onClick).toHaveBeenCalledOnce();
    expect(
      wrapper.findAllComponents(UiIcon).map((icon) => icon.props("icon")),
    ).toEqual([
      "account_circle",
      "collapse",
    ]);
  });
  it("preserves a fixed leading icon while the trigger follows the theme", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(UiNavigationTrigger, {
      global: {
        provide: theme.provide,
      },
      props: {
        open: false,
        panelId: "contents",
        icon: {
          icon: "delete",
          palette: "red",
          state: "active",
          fixedState: true,
        },
      },
      slots: {
        default: () => "Sections",
      },
    });
    expect(wrapper.getComponent(UiButton).props("useThematicPalette")).toBe(
      true,
    );
    expect(
      wrapper.findAllComponents(UiIcon).map((icon) => icon.props("icon")),
    ).toEqual([
      "delete",
      "expand",
    ]);
    expect(wrapper.findAllComponents(UiIcon)[0]?.props()).toMatchObject({
      palette: "red",
      state: "active",
      fixedState: true,
    });
    theme.palette.value = "forest";
    await wrapper.setProps({
      open: true,
    });
    expect(wrapper.findAllComponents(UiIcon)[0]?.props()).toMatchObject({
      palette: "red",
      state: "active",
      fixedState: true,
    });
    expect(wrapper.findAllComponents(UiIcon)[1]?.props("icon")).toBe(
      "collapse",
    );
    expect(wrapper.get("button").attributes("aria-expanded")).toBe("true");
  });
});
