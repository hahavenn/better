import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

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
});
