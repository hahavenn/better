/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed, watch } from "vue";

const { orderStore, spacesStore } = vi.hoisted(() => ({
  orderStore: {
    order: {
      pinned: [] as string[],
      regular: [] as string[],
    },
    reconcile: vi.fn(),
  },
  spacesStore: {
    get unarchivedSpaces() {
      return this.spaces.filter((space) => !space.archivedAt);
    },
    spaces: [] as {
      id: string;
      archivedAt?: string;
    }[],
  },
}));

vi.mock("#imports", () => ({
  computed,
  watch,
}));

vi.mock("~~/app/stores/spaces/index.ts", () => ({
  default: () => spacesStore,
}));

vi.mock("~~/app/stores/spaces/order.ts", () => ({
  default: () => orderStore,
}));

import useSpacesOrder from "~/composables/useSpacesOrder.js";

describe("useSpacesOrder", () => {
  beforeEach(() => {
    orderStore.order = {
      pinned: [],
      regular: [],
    };
    orderStore.reconcile.mockReset();
    spacesStore.spaces = [];
  });

  it("reconciles the space list immediately", () => {
    useSpacesOrder();
    expect(orderStore.reconcile).toHaveBeenCalledWith([]);
  });

  it("maps order ids to their space groups and skips stale ids", () => {
    const pinned = {
      id: "pinned-id",
    };
    const regular = {
      id: "regular-id",
    };
    spacesStore.spaces = [
      regular,
      pinned,
    ];
    orderStore.order = {
      pinned: [
        "missing-id",
        pinned.id,
      ],
      regular: [
        regular.id,
      ],
    };

    const result = useSpacesOrder();

    expect(result.pinnedSpaces.value).toEqual([
      pinned,
    ]);
    expect(result.regularSpaces.value).toEqual([
      regular,
    ]);
  });
});
