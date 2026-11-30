import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

type UiButtonExposed = {
  blur: () => void;
  focus: () => void;
};

describe("UiButton", () => {
  it("renders slot content and uses button type by default", async () => {
    const wrapper = await mountSuspended(UiButton, {
      slots: {
        default: "Create space",
      },
    });
    const button = wrapper.get("button");

    expect(button.text()).toBe("Create space");
    expect(button.attributes("type")).toBe("button");
    expect(button.attributes()).not.toHaveProperty("disabled");
  });

  it("exposes stable mobile and desktop default sizes for responsive CSS", async () => {
    const wrapper = await mountSuspended(UiButton);
    const style = wrapper.get("button").attributes("style");

    expect(style).toContain("--ui-button-size-mobile: var(--s-13)");
    expect(style).toContain("--ui-button-size-desktop: var(--s-16)");
  });

  it("renders the configured icon and inherits the button palette", async () => {
    const wrapper = await mountSuspended(UiButton, {
      props: {
        icon: {
          icon: "add",
          rotateTurn: 0.25,
          scale: 0.8,
        },
        palette: "green",
      },
    });

    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      icon: "add",
      palette: "green",
      rotateTurn: 0.25,
      scale: 0.8,
    });
  });

  it("allows the icon palette to override the button palette", async () => {
    const wrapper = await mountSuspended(UiButton, {
      props: {
        icon: {
          icon: "delete",
          palette: "red",
        },
        palette: "neutral",
      },
    });

    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("red");
  });

  it("updates a fixed icon independently of control colors and loading", async () => {
    const wrapper = await mountSuspended(UiButton, {
      props: {
        palette: "blue",
        icon: {
          icon: "delete",
          palette: "red",
          state: "focus",
          fixedState: true,
        },
      },
    });

    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      state: "focus",
      fixedState: true,
    });

    await wrapper.setProps({
      isLoading: true,
    });
    expect(wrapper.get("button").attributes()).toHaveProperty("disabled");
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      icon: "progress_activity",
      state: "focus",
      fixedState: true,
    });

    await wrapper.setProps({
      isLoading: false,
      icon: {
        icon: "delete",
        state: "active",
      },
    });
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      fixedState: false,
      palette: "blue",
      state: "active",
    });
  });

  it("updates palette accents and stateful icons without losing nested slot content", async () => {
    const wrapper = await mountSuspended(UiButton, {
      props: {
        icon: {
          icon: "add",
        },
        palette: "green",
      },
      slots: {
        default: "<span>Create <strong>item</strong></span>",
      },
    });
    const button = wrapper.get("button");
    expect(button.text()).toBe("Create item");

    await wrapper.setProps({
      palette: "blue",
      icon: {
        icon: "delete",
        palette: "red",
      },
    });
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("red");
    expect(button.text()).toBe("Create item");

    await wrapper.setProps({
      isLoading: true,
    });
    expect(button.attributes()).toHaveProperty("disabled");
    expect(button.attributes("aria-busy")).toBe("true");
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe(
      "progress_activity",
    );
    expect(button.text()).toBe("Create item");

    await wrapper.setProps({
      isLoading: false,
      disabled: true,
    });
    expect(button.attributes()).toHaveProperty("disabled");
    expect(wrapper.getComponent(UiIcon).props("icon")).toBe("delete");
    expect(button.text()).toBe("Create item");
    await wrapper.setProps({
      disabled: false,
    });
    expect(button.attributes("disabled")).toBeUndefined();
  });

  it("disables the native button when disabled", async () => {
    const wrapper = await mountSuspended(UiButton, {
      props: {
        disabled: true,
      },
    });

    expect(wrapper.get("button").attributes()).toHaveProperty("disabled");
  });

  it("shows a busy disabled loader while loading", async () => {
    const wrapper = await mountSuspended(UiButton, {
      props: {
        icon: {
          icon: "add",
        },
        isLoading: true,
      },
      slots: {
        default: "Create",
      },
    });
    const button = wrapper.get("button");
    const icon = wrapper.getComponent(UiIcon);

    expect(button.attributes()).toHaveProperty("disabled");
    expect(button.attributes("aria-busy")).toBe("true");
    expect(icon.props("icon")).toBe("progress_activity");
    expect(icon.classes()).toContain("loading_spinner");
    expect(button.text()).toBe("Create");
  });

  it("forwards pressed state and an explicit submit type", async () => {
    const wrapper = await mountSuspended(UiButton, {
      props: {
        ariaPressed: true,
        type: "submit",
      },
    });
    const button = wrapper.get("button");

    expect(button.attributes("aria-pressed")).toBe("true");
    expect(button.attributes("type")).toBe("submit");
  });

  it("exposes focus and blur methods", async () => {
    const wrapper = await mountSuspended(UiButton, {
      attachTo: document.body,
    });
    const exposed = wrapper.vm as unknown as UiButtonExposed;
    const button = wrapper.get("button").element;

    exposed.focus();
    expect(document.activeElement).toBe(button);

    exposed.blur();
    expect(document.activeElement).not.toBe(button);
    wrapper.unmount();
  });
});

describe("UiLinkButton", () => {
  it("supports fixed icon state while retaining native navigation", async () => {
    const wrapper = await mountSuspended(UiLinkButton, {
      props: {
        to: "/profile",
        icon: {
          icon: "account_circle",
          state: "active",
          fixedState: true,
        },
      },
    });

    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      state: "active",
      fixedState: true,
    });
    expect(wrapper.get("a").attributes("href")).toContain("/profile");
  });

  it("renders a native link with button visuals and a configured icon", async () => {
    const wrapper = await mountSuspended(UiLinkButton, {
      props: {
        icon: {
          icon: "account_circle",
        },
        to: "/profile",
      },
      slots: {
        default: "Profile",
      },
    });
    const link = wrapper.get("a");

    expect(link.attributes("href")).toContain("/profile");
    expect(link.classes()).toContain("ui_button_base");
    expect(link.text()).toBe("Profile");
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      icon: "account_circle",
      palette: "neutral",
    });
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("keeps navigation and nested labels while updating its palette and icon override", async () => {
    const wrapper = await mountSuspended(UiLinkButton, {
      props: {
        icon: {
          icon: "add",
        },
        palette: "green",
        to: "/profile",
      },
      slots: {
        default: "<span>Open <strong>profile</strong></span>",
      },
    });
    const link = wrapper.get("a");
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("green");

    await wrapper.setProps({
      palette: "blue",
      icon: {
        icon: "account_circle",
        palette: "red",
      },
    });
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("red");
    expect(link.attributes("href")).toContain("/profile");
    expect(link.text()).toBe("Open profile");
    expect(wrapper.find("button").exists()).toBe(false);
  });
  it.each([
    UiButton,
    UiLinkButton,
  ])(
    "uses the reactive theme and supports an explicit opt-out for %s",
    async (component) => {
      const theme = themePalette();
      const wrapper = await mountSuspended(component, {
        global: {
          provide: theme.provide,
        },
        props: {
          palette: "red",
          icon: {
            icon: "check",
          },
          to: "/en/create",
        },
        slots: {
          default: "Continue",
        },
      });
      expect(wrapper.props("useThematicPalette")).toBe(true);
      expect(wrapper.getComponent(UiIcon).props("palette")).toBe("forest");
      theme.palette.value = "blue";
      await wrapper.vm.$nextTick();
      expect(wrapper.getComponent(UiIcon).props("palette")).toBe("blue");
      await wrapper.setProps({
        useThematicPalette: false,
      });
      expect(wrapper.getComponent(UiIcon).props("palette")).toBe("red");
      expect(wrapper.text()).toBe("Continue");
      wrapper.unmount();
    },
  );
});

describe("optional wrapping", () => {
  it.each([
    UiButton,
    UiLinkButton,
  ])(
    "keeps slot labels, icon and native semantics while toggling wrap for %s",
    async (component) => {
      const wrapper = await mountSuspended(component, {
        props: {
          to: "/en/profile",
          icon: {
            icon: "copy",
          },
          wrapText: true,
        },
        slots: {
          default: "<strong>Copy image</strong> to clipboard",
        },
      });
      expect(wrapper.props("wrapText")).toBe(true);
      expect(wrapper.get("strong").text()).toBe("Copy image");
      expect(wrapper.getComponent(UiIcon).props("icon")).toBe("copy");
      await wrapper.setProps({
        wrapText: false,
      });
      expect(wrapper.text()).toBe("Copy image to clipboard");
      expect(
        wrapper.find(component === UiButton ? "button" : "a").exists(),
      ).toBe(true);
      wrapper.unmount();
    },
  );
});
