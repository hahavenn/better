/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useContextModeStore from "~~/app/stores/contextMode.js";
import useNotesUiStore from "~~/app/stores/spaces/values/notes/ui.js";

describe("notes UI store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("shares the add, delete-all, drag, and expansion state between consumers", () => {
    const first = useNotesUiStore();
    const second = useNotesUiStore();

    first.isDeleteAllDialogOpen = true;
    first.isNoteAdding = true;
    second.isNoteDragging = true;
    first.setAllExpanded(false);

    expect(second.isNoteAdding).toBe(true);
    expect(second.isDeleteAllDialogOpen).toBe(true);
    expect(first.isNoteDragging).toBe(true);
    expect(second.expansionRequest).toEqual({
      expanded: false,
      sequence: 1,
    });
  });

  it("creates a new request when the same expansion action is repeated", () => {
    const store = useNotesUiStore();

    store.setAllExpanded(true);
    store.setAllExpanded(true);

    expect(store.expansionRequest).toEqual({
      expanded: true,
      sequence: 2,
    });
  });

  it("cancels the native gesture first and guards persisted reordering", () => {
    const store = useNotesUiStore();
    const context = useContextModeStore();
    store.isNoteDragging = true;
    store.isNativeDragging = true;
    context.escape();
    expect(store.dragCancelRequest).toBe(1);
    expect(store.isNoteDragging).toBe(true);
    store.isNativeDragging = false;
    store.isNoteReordering = true;
    expect(store.stopDragging()).toBe(false);
    context.escape();
    expect(store.isNoteDragging).toBe(true);
    store.isNoteReordering = false;
    context.escape();
    expect(store.isNoteDragging).toBe(false);
  });

  it("resets all UI modes", () => {
    const store = useNotesUiStore();
    store.isDeleteAllDialogOpen = true;
    store.isNoteAdding = true;
    store.noteAddingPosition = "end";
    store.isNoteCreating = true;
    store.isNoteDragging = true;
    store.isNoteReordering = true;
    store.isNativeDragging = true;
    store.setAllExpanded(false);

    store.reset();

    expect(store.expansionRequest).toBeNull();
    expect(store.isDeleteAllDialogOpen).toBe(false);
    expect(store.isNoteAdding).toBe(false);
    expect(store.isNoteDragging).toBe(false);
    expect(store.noteAddingPosition).toBe("start");
    expect(store.isNoteCreating).toBe(false);
    expect(store.isNoteReordering).toBe(false);
    expect(store.isNativeDragging).toBe(false);
    expect(useContextModeStore().activeOwner).toBeNull();
  });
});
