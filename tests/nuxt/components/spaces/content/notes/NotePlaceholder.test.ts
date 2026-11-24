/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";

import NotePlaceholder from "~/components/spaces/content/notes/NotePlaceholder.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

describe("NotePlaceholder", () => {
  beforeEach(() => {
    useNotesUiStore().isNoteAdding = true;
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

  it("emits null for a whitespace-only name from the create button", async () => {
    const wrapper = await mountSuspended(NotePlaceholder);

    await wrapper.find("input").setValue("   ");
    await wrapper.find("button").trigger("click");

    expect(wrapper.emitted("create")).toEqual([
      [
        null,
      ],
    ]);
  });

  it("emits null for an empty name from Enter", async () => {
    const wrapper = await mountSuspended(NotePlaceholder);

    await wrapper.find("input").trigger("keydown.enter");

    expect(wrapper.emitted("create")).toEqual([
      [
        null,
      ],
    ]);
  });

  it("keeps add mode when an internal pointer action has no related focus target", async () => {
    const wrapper = await mountSuspended(NotePlaceholder);
    const input = wrapper.get("input");
    const createButton = wrapper.get("button");

    await input.setValue("Shopping");

    createButton.element.dispatchEvent(
      new Event("pointerdown", {
        bubbles: true,
      }),
    );
    input.element.dispatchEvent(
      new FocusEvent("focusout", {
        bubbles: true,
        relatedTarget: null,
      }),
    );

    expect(useNotesUiStore().isNoteAdding).toBe(true);

    await createButton.trigger("click");

    expect(wrapper.emitted("create")).toEqual([
      [
        "Shopping",
      ],
    ]);
  });

  it("leaves add mode when focus moves outside the form", async () => {
    const wrapper = await mountSuspended(NotePlaceholder);

    await wrapper.find("form").trigger("focusout", {
      relatedTarget: null,
    });

    expect(useNotesUiStore().isNoteAdding).toBe(false);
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

    expect(useNotesUiStore().isNoteAdding).toBe(true);
  });
  it("keeps the draft while its embedded create action follows the theme", async () => {
    const theme = themePalette("blue");
    const wrapper = await mountSuspended(NotePlaceholder, {
      global: {
        provide: theme.provide,
      },
    });
    await wrapper.get("input").setValue("Draft");
    expect(wrapper.getComponent(UiInput).props("useThematicPalette")).toBe(
      true,
    );
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("blue");
    theme.palette.value = "forest";
    await wrapper.vm.$nextTick();
    expect(wrapper.get("input").element.value).toBe("Draft");
    expect(wrapper.getComponent(UiIcon).props("palette")).toBe("forest");
    expect(wrapper.emitted("create")).toBeUndefined();
    wrapper.unmount();
  });
});
