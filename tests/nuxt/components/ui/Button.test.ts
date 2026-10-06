import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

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
        default: "Create workspace",
      },
    });
    const button = wrapper.get("button");

    expect(button.text()).toBe("Create workspace");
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
  });
});

describe("UiLinkButton", () => {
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
});
