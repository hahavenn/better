import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useSelectionStore from "~~/app/stores/selection/index.js";

describe("selection store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("activates a new empty selection session", () => {
    const store = useSelectionStore();
    store.select("stale-id");

    store.activate();

    expect(store.isActive).toBe(true);
    expect(store.selectedIds).toEqual([]);
  });

  it("selects ids without duplicates and deselects them", () => {
    const store = useSelectionStore();

    store.select("first-id");
    store.select("first-id");
    store.select("second-id");
    expect(store.selectedIds).toEqual([
      "first-id",
      "second-id",
    ]);

    store.deselect("first-id");
    expect(store.selectedIds).toEqual([
      "second-id",
    ]);
  });

  it("toggles implicitly or applies an explicit selection state", () => {
    const store = useSelectionStore();

    store.toggle("first-id");
    store.toggle("second-id", true);
    store.toggle("second-id", true);
    store.toggle("first-id", false);

    expect(store.selectedIds).toEqual([
      "second-id",
    ]);
  });

  it("selects all unique ids", () => {
    const store = useSelectionStore();
    store.activate();

    store.selectAll([
      "first-id",
      "first-id",
      "second-id",
    ]);
    expect(store.selectedIds).toEqual([
      "first-id",
      "second-id",
    ]);
  });

  it("reconciles the selection with currently valid ids", () => {
    const store = useSelectionStore();
    store.select("first-id");
    store.select("removed-id");
    store.select("third-id");

    store.reconcile([
      "first-id",
      "third-id",
      "unselected-id",
    ]);

    expect(store.selectedIds).toEqual([
      "first-id",
      "third-id",
    ]);
  });

  it("resets every selected id and ends the selection session", () => {
    const store = useSelectionStore();
    store.activate();
    store.select("first-id");
    store.select("second-id");

    store.reset();

    expect(store.isActive).toBe(false);
    expect(store.selectedIds).toEqual([]);
  });
});
