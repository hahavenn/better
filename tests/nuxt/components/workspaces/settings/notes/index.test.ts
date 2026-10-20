import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it, vi } from "vitest";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import NotesSettings from "~/components/workspaces/settings/notes/index.vue";

const breakpoints = vi.hoisted(() => ({
  isDesktop: {
    __v_isRef: true,
    value: true,
  },
}));

vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => breakpoints,
}));

const SETTINGS = {
  defaultExpanded: true,
  deleteNoteValuesWithoutConfirm: false,
  deleteNotesWithoutConfirm: false,
  progressBar: false,
};

describe("NotesSettings", () => {
  it("merges a toggled setting without dropping the other fields", async () => {
    const wrapper = await mountSuspended(NotesSettings, {
      props: {
        modelValue: SETTINGS,
      },
    });
    const checkboxes = wrapper.findAllComponents(UiCheckbox);

    checkboxes[0]?.vm.$emit("update:modelValue", true);
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([
      {
        ...SETTINGS,
        progressBar: true,
      },
    ]);
  });

  it("stores the inverse of the collapse-on-open checkbox", async () => {
    const wrapper = await mountSuspended(NotesSettings, {
      props: {
        modelValue: SETTINGS,
      },
    });

    wrapper
      .findAllComponents(UiCheckbox)[1]
      ?.vm.$emit("update:modelValue", true);
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([
      {
        ...SETTINGS,
        defaultExpanded: false,
      },
    ]);
  });

  it("updates each deletion confirmation setting independently", async () => {
    const wrapper = await mountSuspended(NotesSettings, {
      props: {
        modelValue: SETTINGS,
      },
    });
    const checkboxes = wrapper.findAllComponents(UiCheckbox);

    checkboxes[2]?.vm.$emit("update:modelValue", true);
    checkboxes[3]?.vm.$emit("update:modelValue", true);
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        {
          ...SETTINGS,
          deleteNotesWithoutConfirm: true,
        },
      ],
      [
        {
          ...SETTINGS,
          deleteNoteValuesWithoutConfirm: true,
          deleteNotesWithoutConfirm: true,
        },
      ],
    ]);
  });

  it("hides the desktop-only setting on mobile", async () => {
    breakpoints.isDesktop.value = false;
    const wrapper = await mountSuspended(NotesSettings, {
      props: {
        modelValue: SETTINGS,
      },
    });

    expect(wrapper.findAllComponents(UiCheckbox)).toHaveLength(3);
    breakpoints.isDesktop.value = true;
  });
});
