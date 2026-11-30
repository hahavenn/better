import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";
import { h } from "vue";

import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiIconText from "~/components/ui/Icon/UiIconText.vue";

describe("UiIcon", () => {
  it("renders the selected registry icon as decorative content", async () => {
    const wrapper = await mountSuspended(UiIcon, {
      props: {
        icon: "settings",
      },
    });
    const icon = wrapper.get(".ui_icon");

    expect(icon.attributes("aria-hidden")).toBe("true");
    expect(icon.find("svg").exists()).toBe(true);
    expect(icon.attributes()).not.toHaveProperty("role");
  });

  it("renders different registry entries", async () => {
    const addIcon = await mountSuspended(UiIcon, {
      props: {
        icon: "add",
      },
    });
    const deleteIcon = await mountSuspended(UiIcon, {
      props: {
        icon: "delete",
      },
    });

    expect(deleteIcon.get("svg").html()).not.toBe(addIcon.get("svg").html());
  });

  it("accepts reactive state fixation without changing decorative semantics", async () => {
    const wrapper = await mountSuspended(UiIcon, {
      props: {
        icon: "delete",
      },
    });

    expect(wrapper.props()).toMatchObject({
      state: "default",
      fixedState: false,
      onFill: false,
    });
    await wrapper.setProps({
      state: "focus",
      fixedState: true,
      palette: "red",
      onFill: true,
    });
    expect(wrapper.props()).toMatchObject({
      state: "focus",
      fixedState: true,
      palette: "red",
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("svg").exists()).toBe(true);
    expect(wrapper.attributes()).not.toHaveProperty("state");
    expect(wrapper.props("onFill")).toBe(true);
    expect(wrapper.attributes()).not.toHaveProperty("onfill");
    expect(wrapper.attributes()).not.toHaveProperty("fixedstate");
  });
});

describe("UiIconText", () => {
  it("renders icon and text slots", async () => {
    const wrapper = await mountSuspended(UiIconText, {
      slots: {
        icon: "Icon content",
        text: "Settings",
      },
    });

    expect(wrapper.text()).toContain("Icon content");
    expect(wrapper.get("span").text()).toBe("Settings");
  });

  it("exposes the hover modifier", async () => {
    const wrapper = await mountSuspended(UiIconText, {
      props: {
        hoverEnable: true,
      },
    });

    expect(wrapper.get("div").classes()).toContain("hoverEnable");
  });
  it("preserves an explicitly fixed slotted icon independently of text palette updates", async () => {
    const wrapper = await mountSuspended(UiIconText, {
      props: {
        palette: "blue",
        hoverEnable: true,
      },
      slots: {
        icon: () =>
          h(UiIcon, {
            icon: "delete",
            palette: "red",
            state: "active",
            fixedState: true,
          }),
        text: () => "Delete",
      },
    });
    await wrapper.setProps({
      palette: "forest",
    });
    expect(wrapper.getComponent(UiIcon).props()).toMatchObject({
      palette: "red",
      state: "active",
      fixedState: true,
    });
    expect(wrapper.text()).toBe("Delete");
    expect(wrapper.getComponent(UiIcon).attributes("aria-hidden")).toBe("true");
    wrapper.unmount();
  });
});
