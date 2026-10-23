import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import { DEFAULT_NOTES_SETTINGS } from "~~/shared/constants/spaces/settings/notes.js";

import SpaceOptions from "~/components/spaces/SpaceOptions.vue";
import SpaceNotesSettings from "~/components/spaces/settings/notes/index.vue";

describe("SpaceOptions", () => {
  it("renders the settings component registered for the space type", async () => {
    const wrapper = await mountSuspended(SpaceOptions, {
      props: {
        modelValue: null,
        type: "notes",
      },
    });

    expect(wrapper.findComponent(SpaceNotesSettings).exists()).toBe(true);
  });

  it("initializes the type's default settings on mount", async () => {
    const wrapper = await mountSuspended(SpaceOptions, {
      props: {
        modelValue: null,
        type: "notes",
      },
    });

    expect(wrapper.emitted("update:modelValue")).toEqual([
      [
        DEFAULT_NOTES_SETTINGS,
      ],
    ]);
  });
});
