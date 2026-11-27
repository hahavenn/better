/**
 * Notes drag resource tests.
 *
 * @module-tag space/notes
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { computed, effectScope, shallowRef } from "vue";

import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import useContextModeStore from "~/stores/contextMode.js";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.js";

vi.mock("~/stores/spaces/values/notes/index.ts", () => ({
  default: () => ({
    update: vi.fn(),
  }),
}));
vi.mock("~/composables/useActiveSpace.js", () => ({
  default: () =>
    shallowRef({
      id: "space",
    }),
}));
vi.mock("~/composables/useContainerLoading.ts", () => ({
  default: () => ({
    track: vi.fn(),
  }),
}));

import useNotesDragAndDrop from "~/composables/useNotesDragAndDrop.js";

describe("native drag resource ownership", () => {
  afterEach(() => {
    useNotesUiStore().reset();
    document.body.innerHTML = "";
  });

  it.each([
    "escape",
    "dispose",
  ])("removes the cloned drag image on %s", (release) => {
    document.body.innerHTML =
      '<ul><li id="card"><button id="handle">Drag note</button></li></ul>';
    const handle = document.getElementById("handle");
    const scope = effectScope();
    const notes = [
      {
        id: "note",
      },
    ] as NoteBaseWithItems[];
    const drag = scope.run(() =>
      useNotesDragAndDrop({
        notes: computed(() => notes),
        notesListRef: shallowRef(null),
        refresh: vi.fn(),
      }),
    );
    if (!drag) {
      throw new Error("Drag owner not created");
    }
    useNotesUiStore().isNoteDragging = true;
    const transfer = new DataTransfer();
    const image = vi
      .spyOn(transfer, "setDragImage")
      .mockImplementation(() => undefined);
    const event = new DragEvent("dragstart", {
      dataTransfer: transfer,
    });
    Object.defineProperties(event, {
      currentTarget: {
        value: handle,
      },
      dataTransfer: {
        value: transfer,
      },
    });
    drag.onDragstart("note", event);
    expect(image).toHaveBeenCalledOnce();
    const ghost = document.body.querySelector('[aria-hidden="true"]');
    expect(ghost).not.toBeNull();
    expect(ghost?.querySelector("[id]")).toBeNull();
    expect(drag.draggedNoteId.value).toBe("note");
    if (release === "escape") {
      useContextModeStore().escape();
      expect(useNotesUiStore().isNoteDragging).toBe(true);
    } else {
      scope.stop();
    }
    expect(drag.draggedNoteId.value).toBeNull();
    expect(document.body.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(useNotesUiStore().isNativeDragging).toBe(false);
    scope.stop();
  });
});
