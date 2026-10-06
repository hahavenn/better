import { mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useNotesContentState from "~/components/workspaces/content/notes/state.js";

import NotesControls from "~/components/workspaces/controls/notes/index.vue";

const breakpoints = vi.hoisted(() => ({
  isDesktop: {
    value: true,
  },
  isMobile: {
    value: false,
  },
}));

vi.mock("~/composables/useBreakpoints.ts", () => ({
  default: () => breakpoints,
}));

describe("NotesControls", () => {
  beforeEach(() => {
    useNotesContentState().isNoteAdding.value = false;
    breakpoints.isDesktop.value = true;
    breakpoints.isMobile.value = false;
  });

  it("toggles the shared add-note mode", async () => {
    const wrapper = await mountSuspended(NotesControls);

    await wrapper.find("button").trigger("click");
    expect(useNotesContentState().isNoteAdding.value).toBe(true);

    await wrapper.find("button").trigger("click");
    expect(useNotesContentState().isNoteAdding.value).toBe(false);
  });

  it("renders a labelled square button on mobile", async () => {
    breakpoints.isDesktop.value = false;
    breakpoints.isMobile.value = true;
    const wrapper = await mountSuspended(NotesControls);
    const button = wrapper.find("button");

    expect(button.attributes("aria-label")).toBeTruthy();
    expect(button.text()).toBe("");
  });
});
