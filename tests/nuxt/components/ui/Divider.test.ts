import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import UiDivider from "~/components/ui/Divider/UiDivider.vue";

describe("UiDivider", () => {
  it("renders a decorative horizontal divider by default", async () => {
    const wrapper = await mountSuspended(UiDivider);
    const divider = wrapper.get(".ui_divider");

    expect(divider.attributes("aria-hidden")).toBe("true");
    expect(divider.classes()).toContain("horizontal");
    expect(divider.attributes()).not.toHaveProperty("role");
  });

  it("supports vertical orientation", async () => {
    const wrapper = await mountSuspended(UiDivider, {
      props: {
        orientation: "vertical",
      },
    });

    expect(wrapper.get(".ui_divider").classes()).toContain("vertical");
  });
  it("keeps decorative semantics while changing its thematic preference", async () => {
    const theme = themePalette();
    const wrapper = await mountSuspended(UiDivider, {
      global: {
        provide: theme.provide,
      },
    });
    expect(wrapper.props("useThematicPalette")).toBe(true);
    theme.palette.value = "blue";
    await wrapper.vm.$nextTick();
    await wrapper.setProps({
      useThematicPalette: false,
      palette: "red",
      orientation: "vertical",
      thickness: "--s-1",
    });
    expect(wrapper.attributes("aria-hidden")).toBe("true");
    expect(wrapper.props()).toMatchObject({
      palette: "red",
      orientation: "vertical",
      thickness: "--s-1",
      useThematicPalette: false,
    });
    wrapper.unmount();
  });
});
