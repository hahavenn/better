/**
 * Tests for auth.
 *
 * @module-tag auth
 */
import { createPinia, disposePinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useRequestsStore from "~~/app/stores/requests.js";

beforeEach(() => setActivePinia(createPinia()));

describe("request lifecycle", () => {
  it("blocks the current generation and resumes with a fresh signal", () => {
    const store = useRequestsStore();
    const previous = store.getSignal();
    store.stop();
    store.stop();
    expect(store.isBlocked).toBe(true);
    expect(previous.aborted).toBe(true);
    expect(store.getSignal()).toBe(previous);
    store.resume();
    expect(store.isBlocked).toBe(false);
    expect(store.getSignal().aborted).toBe(false);
    expect(previous.aborted).toBe(true);
    const current = store.getSignal();
    store.resume();
    expect(store.getSignal()).toBe(current);
  });

  it("isolates application instances and aborts on disposal", () => {
    const firstPinia = createPinia();
    const secondPinia = createPinia();
    const first = useRequestsStore(firstPinia);
    const second = useRequestsStore(secondPinia);
    disposePinia(firstPinia);
    expect(first.getSignal().aborted).toBe(true);
    expect(second.getSignal().aborted).toBe(false);
    disposePinia(secondPinia);
  });
});
