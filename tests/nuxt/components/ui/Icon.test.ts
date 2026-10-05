import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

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
});
