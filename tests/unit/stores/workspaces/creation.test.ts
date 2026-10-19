import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useWorkspaceCreationStore from "~~/app/stores/workspaces/creation.js";

const PRESET = {
  type: "notes" as const,
  values: [
    {
      afterId: null,
      canBeComplete: true,
      createdAt: null,
      id: null,
      name: "Source note",
      updatedAt: null,
      values: [],
      workspaceId: null,
    },
  ],
};
const POST_ACTION = {
  data: {
    action: "test",
  },
  type: "notes" as const,
};

describe("workspace creation store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("stores a type-specific creation preset", () => {
    const store = useWorkspaceCreationStore();

    store.setPreset(PRESET);

    expect(store.preset).toBe(PRESET);
    expect(store.postAction).toBeNull();
  });

  it("stores an opaque post-creation action and clears the preset", () => {
    const store = useWorkspaceCreationStore();
    store.setPreset(PRESET);

    store.setPostAction(POST_ACTION);

    expect(store.postAction).toBe(POST_ACTION);
    expect(store.preset).toBeNull();
  });

  it("clears a post-creation action when setting a preset", () => {
    const store = useWorkspaceCreationStore();
    store.setPostAction(POST_ACTION);

    store.setPreset(PRESET);

    expect(store.postAction).toBeNull();
    expect(store.preset).toBe(PRESET);
  });

  it("resets the preset and post-creation action", () => {
    const store = useWorkspaceCreationStore();
    store.setPreset(PRESET);
    store.setPostAction(POST_ACTION);

    store.reset();

    expect(store.preset).toBeNull();
    expect(store.postAction).toBeNull();
  });
});
