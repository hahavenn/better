/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { mountSuspended } from "@nuxt/test-utils/runtime";
import { beforeEach, describe, expect, it, vi } from "vitest";

import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";

import NotesControls from "~/components/spaces/controls/notes/index.vue";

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
    useNotesUiStore().isNoteAdding = false;
    breakpoints.isDesktop.value = true;
    breakpoints.isMobile.value = false;
  });

  it("toggles the shared add-note mode", async () => {
    const wrapper = await mountSuspended(NotesControls);

    await wrapper.find("button").trigger("click");
    expect(useNotesUiStore().isNoteAdding).toBe(true);

    await wrapper.find("button").trigger("click");
    expect(useNotesUiStore().isNoteAdding).toBe(false);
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
