import { mountSuspended } from "@nuxt/test-utils/runtime";
import { describe, expect, it } from "vitest";

import { DEFAULT_NOTES_SETTINGS } from "~~/shared/constants/workspaces/settings/notes.js";

import WorkspaceNotesSettings from "~/components/workspaces/settings/notes/index.vue";
import WorkspaceOptions from "~/components/workspaces/WorkspaceOptions.vue";

describe("WorkspaceOptions", () => {
  it("renders the settings component registered for the workspace type", async () => {
    const wrapper = await mountSuspended(WorkspaceOptions, {
      props: {
        modelValue: null,
        type: "notes",
      },
    });

    expect(wrapper.findComponent(WorkspaceNotesSettings).exists()).toBe(true);
  });

  it("initializes the type's default settings on mount", async () => {
    const wrapper = await mountSuspended(WorkspaceOptions, {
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
