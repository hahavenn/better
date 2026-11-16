/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import SpaceBaseOptions from "~/components/spaces/SpaceBaseOptions.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

describe("SpaceBaseOptions", () => {
  it("reflects both base settings", async () => {
    const wrapper = await mountSuspended(SpaceBaseOptions, {
      props: {
        modelValue: {
          deleteRequiresPassword: false,
          pinned: true,
        },
      },
    });

    const checkboxes = wrapper.findAllComponents(UiCheckbox);
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]?.props("modelValue")).toBe(false);
    expect(checkboxes[1]?.props("modelValue")).toBe(true);
  });

  it("enables deletion protection while preserving pinning", async () => {
    const wrapper = await mountSuspended(SpaceBaseOptions, {
      props: {
        modelValue: {
          deleteRequiresPassword: false,
          pinned: true,
        },
      },
    });

    await wrapper
      .findAllComponents(UiCheckbox)[0]
      ?.get("button")
      .trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          deleteRequiresPassword: true,
          pinned: true,
        },
      ],
    ]);
  });

  it("enables pinning while preserving deletion protection", async () => {
    const wrapper = await mountSuspended(SpaceBaseOptions, {
      props: {
        modelValue: {
          deleteRequiresPassword: true,
          pinned: false,
        },
      },
    });

    await wrapper
      .findAllComponents(UiCheckbox)[1]
      ?.get("button")
      .trigger("click");

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          deleteRequiresPassword: true,
          pinned: true,
        },
      ],
    ]);
  });
});
