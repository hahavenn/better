/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useSpaceCreationStore from "~~/app/stores/spaces/creation.js";

const PRESET = {
  type: "notes" as const,
  values: [
    {
      afterId: null,
      canBeComplete: true,
      palette: null,
      createdAt: null,
      id: null,
      name: "Source note",
      updatedAt: null,
      items: [],
      spaceId: null,
    },
  ],
};
const POST_ACTION = {
  data: {
    action: "test",
  },
  type: "notes" as const,
};

describe("space creation store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("opens a blank dialog without reusing a previous transfer", () => {
    const store = useSpaceCreationStore();
    expect(store.isOpen).toBe(false);
    store.setPreset(PRESET);
    expect(store.isOpen).toBe(true);
    store.reset();
    expect(store.isOpen).toBe(false);
    store.setPostAction(POST_ACTION);
    expect(store.isOpen).toBe(true);
    store.open();
    expect(store.isOpen).toBe(true);
    expect(store.preset).toBeNull();
    expect(store.postAction).toBeNull();
  });

  it("stores a type-specific creation preset", () => {
    const store = useSpaceCreationStore();

    store.setPreset(PRESET);

    expect(store.preset).toBe(PRESET);
    expect(store.postAction).toBeNull();
  });

  it("stores an opaque post-creation action and clears the preset", () => {
    const store = useSpaceCreationStore();
    store.setPreset(PRESET);

    store.setPostAction(POST_ACTION);

    expect(store.postAction).toBe(POST_ACTION);
    expect(store.preset).toBeNull();
  });

  it("clears a post-creation action when setting a preset", () => {
    const store = useSpaceCreationStore();
    store.setPostAction(POST_ACTION);

    store.setPreset(PRESET);

    expect(store.postAction).toBeNull();
    expect(store.preset).toBe(PRESET);
  });

  it("resets the preset and post-creation action", () => {
    const store = useSpaceCreationStore();
    store.setPreset(PRESET);
    store.setPostAction(POST_ACTION);

    store.reset();

    expect(store.preset).toBeNull();
    expect(store.postAction).toBeNull();
  });
});
