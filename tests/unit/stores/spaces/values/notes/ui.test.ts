/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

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

  it("resets all UI modes", () => {
    const store = useNotesUiStore();
    store.isDeleteAllDialogOpen = true;
    store.isNoteAdding = true;
    store.isNoteDragging = true;
    store.setAllExpanded(false);

    store.reset();

    expect(store.expansionRequest).toBeNull();
    expect(store.isDeleteAllDialogOpen).toBe(false);
    expect(store.isNoteAdding).toBe(false);
    expect(store.isNoteDragging).toBe(false);
  });
});
