import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

const { activeWorkspace } = vi.hoisted(() => ({
  activeWorkspace: {
    value: null as Record<string, unknown> | null,
  },
}));

vi.mock("#imports", () => ({
  computed,
}));

vi.mock("~~/app/composables/useActiveWorkspace.ts", () => ({
  default: () => activeWorkspace,
}));

import useNotesFullWorkspace from "~~/app/composables/useNotesFullWorkspace.js";

describe("useNotesFullWorkspace", () => {
  beforeEach(() => {
    activeWorkspace.value = null;
  });

  it("returns a full notes workspace", () => {
    const workspace = {
      id: "workspace-id",
      type: "notes",
      values: [],
    };
    activeWorkspace.value = workspace;

    expect(useNotesFullWorkspace().value).toBe(workspace);
  });

  it("returns null for base workspace data without values", () => {
    activeWorkspace.value = {
      id: "workspace-id",
      type: "notes",
    };

    expect(useNotesFullWorkspace().value).toBeNull();
  });

  it("returns null for another workspace type", () => {
    activeWorkspace.value = {
      id: "workspace-id",
      type: "other",
      values: [],
    };

    expect(useNotesFullWorkspace().value).toBeNull();
  });
});
