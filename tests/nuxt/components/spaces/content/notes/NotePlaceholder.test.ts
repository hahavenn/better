/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */

import { mountSuspended } from "@nuxt/test-utils/runtime";
import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import themePalette from "~~/tests/nuxt/helpers/themePalette.js";

import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";

import NotePlaceholder from "~/components/spaces/content/notes/NotePlaceholder.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

enableAutoUnmount(afterEach);

describe("NotePlaceholder", () => {
  beforeEach(() => {
    useNotesUiStore().reset();
    useNotesUiStore().isNoteAdding = true;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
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
  it("renders the bottom form outside the list and returns Escape focus to its own button", async () => {
    const button = document.createElement("button");
    button.id = "add-note-end-control";
    document.body.append(button);
    const wrapper = await mountSuspended(NotePlaceholder, {
      attachTo: document.body,
      props: {
        position: "end",
      },
    });
    expect(wrapper.element.tagName).toBe("DIV");
    expect(document.activeElement).toBe(wrapper.get("input").element);
    await wrapper.get("input").trigger("keydown", {
      key: "Escape",
    });
    await flushPromises();
    expect(useNotesUiStore().isNoteAdding).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it("blocks all submit paths while pending and releases a pointer frame on unmount", async () => {
    const requestFrame = vi
      .spyOn(globalThis, "requestAnimationFrame")
      .mockReturnValue(123);
    const cancelFrame = vi.spyOn(globalThis, "cancelAnimationFrame");
    const wrapper = await mountSuspended(NotePlaceholder, {
      props: {
        isLoading: true,
      },
    });
    await wrapper.get("form").trigger("pointerdown");
    await wrapper.get("form").trigger("submit");
    await wrapper.get("input").trigger("keydown", {
      key: "Enter",
    });
    expect(wrapper.emitted("create")).toBeUndefined();
    expect(requestFrame).toHaveBeenCalled();
    wrapper.unmount();
    expect(cancelFrame).toHaveBeenCalledWith(123);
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
