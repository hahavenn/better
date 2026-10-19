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

describe("workspace creation store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("stores a type-specific creation preset", () => {
    const store = useWorkspaceCreationStore();

    store.setPreset(PRESET);

    expect(store.preset).toBe(PRESET);
  });

  it("resets the preset", () => {
    const store = useWorkspaceCreationStore();
    store.setPreset(PRESET);

    store.reset();

    expect(store.preset).toBeNull();
  });
});
