/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

const { activeStore, spacesStore } = vi.hoisted(() => ({
  activeStore: {
    activeId: null as string | null,
  },
  spacesStore: {
    fullSpace: null as {
      id: string;
      values?: unknown[];
    } | null,
    spaces: [] as {
      id: string;
    }[],
  },
}));

vi.mock("#imports", () => ({
  computed,
}));

vi.mock("~~/app/stores/spaces/active.ts", () => ({
  default: () => activeStore,
}));

vi.mock("~~/app/stores/spaces/index.ts", () => ({
  default: () => spacesStore,
}));

import useActiveSpace from "~/composables/useActiveSpace.js";

describe("useActiveSpace", () => {
  beforeEach(() => {
    activeStore.activeId = null;
    spacesStore.fullSpace = null;
    spacesStore.spaces = [];
  });

  it("returns the matching base space as a fallback", () => {
    const base = {
      id: "active-id",
    };
    activeStore.activeId = base.id;
    spacesStore.spaces = [
      base,
    ];

    expect(useActiveSpace().value).toBe(base);
  });

  it("prefers matching full space data", () => {
    const base = {
      id: "active-id",
    };
    const full = {
      id: "active-id",
      values: [],
    };
    activeStore.activeId = base.id;
    spacesStore.spaces = [
      base,
    ];
    spacesStore.fullSpace = full;

    expect(useActiveSpace().value).toBe(full);
  });

  it("ignores full data belonging to another space", () => {
    const base = {
      id: "active-id",
    };
    activeStore.activeId = base.id;
    spacesStore.spaces = [
      base,
    ];
    spacesStore.fullSpace = {
      id: "other-id",
      values: [],
    };

    expect(useActiveSpace().value).toBe(base);
  });

  it("returns null when the active id is absent from the list", () => {
    activeStore.activeId = "missing-id";

    expect(useActiveSpace().value).toBeNull();
  });
});
