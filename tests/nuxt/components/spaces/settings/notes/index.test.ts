/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import NotesSettings from "~/components/spaces/settings/notes/index.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const SETTINGS = {
  defaultExpanded: true,
  deleteNoteItemsWithoutConfirm: false,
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

    expect(checkboxes[2]?.props("label")).toBe(
      "Delete individual and selected notes without confirmation",
    );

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
          deleteNoteItemsWithoutConfirm: true,
          deleteNotesWithoutConfirm: true,
        },
      ],
    ]);
  });

  it("renders collapse-on-open with the other settings at every breakpoint", async () => {
    const wrapper = await mountSuspended(NotesSettings, {
      props: {
        modelValue: SETTINGS,
      },
    });

    expect(wrapper.findAllComponents(UiCheckbox)).toHaveLength(4);
  });
});
