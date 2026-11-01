import { describe, expect, it } from "vitest";

import useSelection from "~~/app/composables/useSelection.js";

describe("useSelection", () => {
  it("creates independent selection sessions", () => {
    const first = useSelection();
    const second = useSelection();

    first.activate();
    first.select("first-id");

    expect(first.isActive.value).toBe(true);
    expect(first.selectedIds.value).toEqual([
      "first-id",
    ]);
    expect(second.isActive.value).toBe(false);
    expect(second.selectedIds.value).toEqual([]);
  });

  it("selects, toggles, reconciles and resets ids", () => {
    const selection = useSelection();

    selection.activate();
    selection.selectAll([
      "first-id",
      "first-id",
      "second-id",
    ]);
    selection.toggle("first-id");
    selection.toggle("third-id", true);
    selection.reconcile([
      "second-id",
      "third-id",
    ]);

    expect(selection.selectedIds.value).toEqual([
      "second-id",
      "third-id",
    ]);

    selection.reset();

    expect(selection.isActive.value).toBe(false);
    expect(selection.selectedIds.value).toEqual([]);
  });
});
