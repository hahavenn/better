import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

const { activeStore, workspacesStore } = vi.hoisted(() => ({
  activeStore: {
    activeId: null as string | null,
  },
  workspacesStore: {
    fullWorkspace: null as {
      id: string;
      values?: unknown[];
    } | null,
    workspaces: [] as {
      id: string;
    }[],
  },
}));

vi.mock("#imports", () => ({
  computed,
}));

vi.mock("~~/app/stores/workspaces/active.ts", () => ({
  default: () => activeStore,
}));

vi.mock("~~/app/stores/workspaces/index.ts", () => ({
  default: () => workspacesStore,
}));

import useActiveWorkspace from "~~/app/composables/useActiveWorkspace.js";

describe("useActiveWorkspace", () => {
  beforeEach(() => {
    activeStore.activeId = null;
    workspacesStore.fullWorkspace = null;
    workspacesStore.workspaces = [];
  });

  it("returns the matching base workspace as a fallback", () => {
    const base = {
      id: "active-id",
    };
    activeStore.activeId = base.id;
    workspacesStore.workspaces = [
      base,
    ];

    expect(useActiveWorkspace().value).toBe(base);
  });

  it("prefers matching full workspace data", () => {
    const base = {
      id: "active-id",
    };
    const full = {
      id: "active-id",
      values: [],
    };
    activeStore.activeId = base.id;
    workspacesStore.workspaces = [
      base,
    ];
    workspacesStore.fullWorkspace = full;

    expect(useActiveWorkspace().value).toBe(full);
  });

  it("ignores full data belonging to another workspace", () => {
    const base = {
      id: "active-id",
    };
    activeStore.activeId = base.id;
    workspacesStore.workspaces = [
      base,
    ];
    workspacesStore.fullWorkspace = {
      id: "other-id",
      values: [],
    };

    expect(useActiveWorkspace().value).toBe(base);
  });

  it("returns null when the active id is absent from the list", () => {
    activeStore.activeId = "missing-id";

    expect(useActiveWorkspace().value).toBeNull();
  });
});
