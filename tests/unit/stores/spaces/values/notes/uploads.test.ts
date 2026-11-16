/**
 * Notes space tests.
 *
 * @module-tag space/notes
 * @module-tag files
 */
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it } from "vitest";

import useNoteUploadsStore from "~~/app/stores/spaces/values/notes/uploads.js";

describe("Notes upload destination focus", () => {
  it("shares a pending destination across views and clears it when the session ends", () => {
    setActivePinia(createPinia());
    const first = useNoteUploadsStore();
    first.destinationNoteId = "note";
    expect(useNoteUploadsStore().destinationNoteId).toBe("note");
    first.reset();
    expect(first.destinationNoteId).toBeNull();
  });
});
