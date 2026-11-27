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
    useNotesUiStore().reset();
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

  it("switches a bottom draft to the head and guards the pending creation", async () => {
    const store = useNotesUiStore();
    store.isNoteAdding = true;
    store.noteAddingPosition = "end";
    const wrapper = await mountSuspended(NotesControls);
    expect(wrapper.get("button").attributes("aria-pressed")).toBe("false");
    await wrapper.get("button").trigger("click");
    expect(store.isNoteAdding).toBe(true);
    expect(store.noteAddingPosition).toBe("start");
    store.isNoteCreating = true;
    await wrapper.vm.$nextTick();
    await wrapper.get("button").trigger("click");
    expect(wrapper.get("button").attributes()).toHaveProperty("disabled");
    expect(store.isNoteAdding).toBe(true);
    wrapper.unmount();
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
