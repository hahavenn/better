import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import useActiveWorkspaceStore from "~~/app/stores/workspaces/active.js";

describe("active workspace store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("sets and resets the active workspace id", () => {
    const store = useActiveWorkspaceStore();

    store.setActive("workspace-id");
    expect(store.activeId).toBe("workspace-id");

    store.reset();
    expect(store.activeId).toBeNull();
  });
});
