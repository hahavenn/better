/**
 * Profile draft ownership and departure coordination.
 *
 * @module-tag profile
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useProfileDraftStore from "~/stores/profile/draft.js";

describe("profile draft coordination", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("allows a clean departure and blocks departure during a write", async () => {
    const store = useProfileDraftStore();
    const owner = store.claim();
    await expect(store.confirmDiscard()).resolves.toBe(true);
    store.update(owner, true, true);
    await expect(store.confirmDiscard()).resolves.toBe(false);
    expect(store.isConfirmationOpen).toBe(false);
  });

  it.each([
    true,
    false,
  ])(
    "deduplicates a dirty departure and resolves with %s",
    async (accepted) => {
      const store = useProfileDraftStore();
      const owner = store.claim();
      store.update(owner, true, false);
      const first = store.confirmDiscard();
      const second = store.confirmDiscard();
      expect(store.isConfirmationOpen).toBe(true);
      store.resolveDiscard(accepted);
      await expect(first).resolves.toBe(accepted);
      await expect(second).resolves.toBe(accepted);
      expect(store.isConfirmationOpen).toBe(false);
    },
  );

  it("rejects an old editor without clearing a newer draft", () => {
    const store = useProfileDraftStore();
    const old = store.claim();
    const current = store.claim();
    store.update(current, true, false);
    store.update(old, false, false);
    store.release(old);
    expect(store.isDirty).toBe(true);
    expect(store.isOwner(old)).toBe(false);
    expect(store.isOwner(current)).toBe(true);
    store.release(current);
    expect(store.isDirty).toBe(false);
  });

  it("cancels an open question and invalidates ownership on session reset", async () => {
    const store = useProfileDraftStore();
    const owner = store.claim();
    store.update(owner, true, false);
    const question = store.confirmDiscard();
    store.reset();
    await expect(question).resolves.toBe(false);
    expect(store.isOwner(owner)).toBe(false);
    expect(store.isDirty).toBe(false);
    expect(store.isSaving).toBe(false);
  });
});
