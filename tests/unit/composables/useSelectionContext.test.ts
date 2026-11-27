import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it } from "vitest";
import { effectScope } from "vue";

import useSelectionContext from "~~/app/composables/useSelectionContext.js";

describe("contextual selection", () => {
  it("clears a replaced selection, guards pending work and releases on disposal", () => {
    setActivePinia(createPinia());
    const scope = effectScope();
    const selections = scope.run(() => [
      useSelectionContext(),
      useSelectionContext(),
    ]);
    const first = selections?.[0];
    const second = selections?.[1];
    if (!(first && second)) {
      throw new Error("Selections not created");
    }
    first.activate();
    first.select("note");
    const capture = first.capture();
    first.isPending.value = true;
    expect(second.activate()).toBe(false);
    expect(first.close()).toBe(false);
    expect(first.selectedIds.value).toEqual([
      "note",
    ]);
    first.isPending.value = false;
    expect(second.activate()).toBe(true);
    expect(capture()).toBe(false);
    expect(first.selectedIds.value).toEqual([]);
    second.select("item");
    second.isPending.value = true;
    scope.stop();
    expect(second.isActive.value).toBe(false);
    expect(second.isPending.value).toBe(false);
    expect(second.selectedIds.value).toEqual([]);
  });
});
