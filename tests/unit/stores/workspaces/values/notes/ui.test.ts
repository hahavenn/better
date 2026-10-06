import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useNotesUiStore from "~~/app/stores/workspaces/values/notes/ui.js";

describe("notes UI store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("shares the add and drag modes between consumers", () => {
    const first = useNotesUiStore();
    const second = useNotesUiStore();

    first.isNoteAdding = true;
    second.isNoteDragging = true;

    expect(second.isNoteAdding).toBe(true);
    expect(first.isNoteDragging).toBe(true);
  });

  it("resets both UI modes", () => {
    const store = useNotesUiStore();
    store.isNoteAdding = true;
    store.isNoteDragging = true;

    store.reset();

    expect(store.isNoteAdding).toBe(false);
    expect(store.isNoteDragging).toBe(false);
  });
});
