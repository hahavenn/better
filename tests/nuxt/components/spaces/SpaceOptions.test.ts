/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import { DEFAULT_NOTES_SETTINGS } from "~~/shared/constants/spaces/settings/notes.js";

import SpaceOptions from "~/components/spaces/SpaceOptions.vue";
import SpaceNotesSettings from "~/components/spaces/settings/notes/index.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";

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

  it("explains that the default settings can be changed later", async () => {
    const wrapper = await mountSuspended(SpaceOptions, {
      props: {
        modelValue: null,
        type: "notes",
      },
    });

    const alert = wrapper.getComponent(UiAlert);

    expect(alert.props("type")).toBe("info");
    expect(alert.text()).toBe(
      "You can keep the default settings and change them later if needed.",
    );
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
