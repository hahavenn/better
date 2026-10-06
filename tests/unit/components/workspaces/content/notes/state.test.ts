import { beforeEach, describe, expect, it } from "vitest";

import useNotesContentState from "~~/app/components/workspaces/content/notes/state.js";

describe("useNotesContentState", () => {
  beforeEach(() => {
    const state = useNotesContentState();
    state.isNoteAdding.value = false;
    state.isNoteDragging.value = false;
  });

  it("shares the add and drag modes between consumers", () => {
    const first = useNotesContentState();
    const second = useNotesContentState();

    first.isNoteAdding.value = true;
    second.isNoteDragging.value = true;

    expect(second.isNoteAdding.value).toBe(true);
    expect(first.isNoteDragging.value).toBe(true);
  });
});
