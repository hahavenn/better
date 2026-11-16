/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

vi.mock("#imports", () => ({
  shallowRef,
}));

import useSessionLifecycleStore from "~~/app/stores/sessionLifecycle.js";

describe("sessionLifecycle store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("deduplicates ending and can be reset", () => {
    const store = useSessionLifecycleStore();
    expect(store.isEnding).toBe(false);
    store.end();
    store.end();
    expect(store.isEnding).toBe(true);
    store.reset();
    expect(store.isEnding).toBe(false);
  });
});
