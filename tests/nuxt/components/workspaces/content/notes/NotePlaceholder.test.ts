import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import useNotesContentState from "~/components/workspaces/content/notes/state.js";

import NotePlaceholder from "~/components/workspaces/content/notes/NotePlaceholder.vue";

describe("NotePlaceholder", () => {
  beforeEach(() => {
    useNotesContentState().isNoteAdding.value = true;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("emits a trimmed non-empty note name", async () => {
    const wrapper = await mountSuspended(NotePlaceholder);
    const input = wrapper.find("input");

    await input.setValue("  Shopping  ");
    await wrapper.find("form").trigger("submit");

    expect(wrapper.emitted("create")).toEqual([
      [
        "Shopping",
      ],
    ]);
  });

  it("does not emit for a whitespace-only name", async () => {
    const wrapper = await mountSuspended(NotePlaceholder);

    await wrapper.find("input").setValue("   ");
    await wrapper.find("form").trigger("submit");

    expect(wrapper.emitted("create")).toBeUndefined();
  });

  it("leaves add mode when focus moves outside the form", async () => {
    const wrapper = await mountSuspended(NotePlaceholder);

    await wrapper.find("form").trigger("focusout", {
      relatedTarget: null,
    });

    expect(useNotesContentState().isNoteAdding.value).toBe(false);
  });

  it("keeps add mode while loading", async () => {
    const wrapper = await mountSuspended(NotePlaceholder, {
      props: {
        isLoading: true,
      },
    });

    await wrapper.find("form").trigger("focusout", {
      relatedTarget: null,
    });

    expect(useNotesContentState().isNoteAdding.value).toBe(true);
  });
});
