import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import SpaceBaseOptions from "~/components/spaces/SpaceBaseOptions.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

describe("SpaceBaseOptions", () => {
  it("reflects the pinned setting", async () => {
    const wrapper = await mountSuspended(SpaceBaseOptions, {
      props: {
        modelValue: {
          pinned: true,
        },
      },
    });

    expect(wrapper.getComponent(UiCheckbox).props("modelValue")).toBe(true);
  });

  it("updates the complete base settings model", async () => {
    const wrapper = await mountSuspended(SpaceBaseOptions, {
      props: {
        modelValue: null,
      },
    });

    await wrapper.get("button").trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          pinned: true,
        },
      ],
    ]);
  });
});
