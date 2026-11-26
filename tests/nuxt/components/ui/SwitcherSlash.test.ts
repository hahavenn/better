import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import type { SwitcherOption } from "~/components/ui/Switcher/Slash/types.js";

import UiSwitcherSlash from "~/components/ui/Switcher/Slash/UiSwitcherSlash.vue";

const OPTIONS = [
  {
    name: "Grid",
    value: "grid",
  },
  {
    name: "List",
    value: "list",
  },
  {
    name: "Compact",
    value: "compact",
  },
] satisfies [
  SwitcherOption,
  SwitcherOption,
  SwitcherOption,
];

describe("UiSwitcherSlash", () => {
  it("renders an accessible option group with separators", async () => {
    const wrapper = await mountSuspended(UiSwitcherSlash, {
      props: {
        modelValue: OPTIONS[0],
        options: OPTIONS,
        title: "Display mode",
      },
    });

    expect(wrapper.get("legend").text()).toBe("Display mode");
    expect(wrapper.get("legend").classes()).toContain("a11y_visible");
    expect(wrapper.findAll("button").map((button) => button.text())).toEqual([
      "Grid",
      "List",
      "Compact",
    ]);
    expect(wrapper.findAll('span[aria-hidden="true"]')).toHaveLength(2);
  });

  it("marks the model option as active", async () => {
    const wrapper = await mountSuspended(UiSwitcherSlash, {
      props: {
        modelValue: OPTIONS[1],
        options: OPTIONS,
        title: "Display mode",
      },
    });
    const buttons = wrapper.findAll("button");

    expect(buttons[0]?.classes()).not.toContain("active");
    expect(buttons[1]?.classes()).toContain("active");
  });

  it("updates the model when an option is clicked", async () => {
    const wrapper = await mountSuspended(UiSwitcherSlash, {
      props: {
        modelValue: OPTIONS[0],
        options: OPTIONS,
        title: "Display mode",
      },
    });

    await wrapper.findAll("button")[1]?.trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        OPTIONS[1],
      ],
    ]);
  });

  it("disables every option", async () => {
    const wrapper = await mountSuspended(UiSwitcherSlash, {
      props: {
        disabled: true,
        modelValue: OPTIONS[0],
        options: OPTIONS,
        title: "Display mode",
      },
    });

    for (const button of wrapper.findAll("button")) {
      expect(button.attributes()).toHaveProperty("disabled");
    }

    await wrapper.findAll("button")[1]?.trigger("click");
    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
  });
});
