/**
 * Notes space tests.
 *
 * @module-tag space/notes
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

const { activeSpace } = vi.hoisted(() => ({
  activeSpace: {
    value: null as Record<string, unknown> | null,
  },
}));

vi.mock("#imports", () => ({
  computed,
}));

vi.mock("~~/app/composables/useActiveSpace.ts", () => ({
  default: () => activeSpace,
}));

import useNotesFullSpace from "~/composables/useNotesFullSpace.js";

describe("useNotesFullSpace", () => {
  beforeEach(() => {
    activeSpace.value = null;
  });

  it("returns a full notes space", () => {
    const space = {
      id: "space-id",
      type: "notes",
      values: [],
    };
    activeSpace.value = space;

    expect(useNotesFullSpace().value).toBe(space);
  });

  it("returns null for base space data without values", () => {
    activeSpace.value = {
      id: "space-id",
      type: "notes",
    };

    expect(useNotesFullSpace().value).toBeNull();
  });

  it("returns null for another space type", () => {
    activeSpace.value = {
      id: "space-id",
      type: "other",
      values: [],
    };

    expect(useNotesFullSpace().value).toBeNull();
  });
});
