/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useActiveSpaceStore from "~~/app/stores/spaces/active.js";

describe("active space store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("sets and resets the active space id", () => {
    const store = useActiveSpaceStore();

    store.setActive("space-id");
    expect(store.activeId).toBe("space-id");

    store.reset();
    expect(store.activeId).toBeNull();
  });
});
