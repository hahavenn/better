import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import Select from "~/components/ui/Select/UiSelect.vue";
import Switcher from "~/components/ui/Switcher/Segmented/UiSwitcherSegmented.vue";
import Page from "~/pages/__test/palettes_ui_element.vue";

enableAutoUnmount(afterEach);
describe("manual control gallery", () => {
  it("keeps switcher examples interactive and independent, with explicit and thematic palette examples", async () => {
    const wrapper = await mountSuspended(Page, {
      global: {
        provide: themePalette("forest").provide,
        stubs: {
          UiInput: true,
          UiTextArea: true,
          UiCheckbox: true,
          UiSelect: true,
          UiButton: true,
          UiLinkButton: true,
          UiDropdown: true,
          UiToast: true,
          UiAlert: true,
          UiIcon: true,
          UiIconText: true,
        },
      },
    });
    const switchers = wrapper.findAllComponents(Switcher);
    expect(switchers).toHaveLength(4);
    const text = switchers[0];
    const icons = switchers[1];
    const themed = switchers[3];
    if (!(text && icons && themed)) {
      throw new Error("Switcher previews missing");
    }
    await text.get('input[value="mb"]').setValue();
    expect(
      text.get<HTMLInputElement>('input[value="mb"]').element.checked,
    ).toBe(true);
    expect(
      themed.get<HTMLInputElement>('input[value="gb"]').element.checked,
    ).toBe(true);
    expect(icons.text()).toContain("Disk");
    expect(switchers[2]?.get("fieldset").attributes()).toHaveProperty(
      "disabled",
    );
    expect(themed.attributes("style")).toContain("--plt-forest-bg-default");
    wrapper.getComponent(Select).vm.$emit("update:modelValue", {
      id: "red",
      name: "red",
    });
    await wrapper.vm.$nextTick();
    expect(text.attributes("style")).toContain("--plt-red-bg-default");
    expect(themed.attributes("style")).toContain("--plt-forest-bg-default");
  });
});
