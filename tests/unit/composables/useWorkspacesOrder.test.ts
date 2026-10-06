import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed, watch } from "vue";

const { orderStore, workspacesStore } = vi.hoisted(() => ({
  orderStore: {
    order: {
      pinned: [] as string[],
      regular: [] as string[],
    },
    reconcile: vi.fn(),
  },
  workspacesStore: {
    workspaces: [] as {
      id: string;
    }[],
  },
}));

vi.mock("#imports", () => ({
  computed,
  watch,
}));

vi.mock("~~/app/stores/workspaces/index.ts", () => ({
  default: () => workspacesStore,
}));

vi.mock("~~/app/stores/workspaces/order.ts", () => ({
  default: () => orderStore,
}));

import useWorkspacesOrder from "~~/app/composables/useWorkspacesOrder.js";

describe("useWorkspacesOrder", () => {
  beforeEach(() => {
    orderStore.order = {
      pinned: [],
      regular: [],
    };
    orderStore.reconcile.mockReset();
    workspacesStore.workspaces = [];
  });

  it("reconciles the workspace list immediately", () => {
    useWorkspacesOrder();
    expect(orderStore.reconcile).toHaveBeenCalledWith([]);
  });

  it("maps order ids to their workspace groups and skips stale ids", () => {
    const pinned = {
      id: "pinned-id",
    };
    const regular = {
      id: "regular-id",
    };
    workspacesStore.workspaces = [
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

    const result = useWorkspacesOrder();

    expect(result.pinnedWorkspaces.value).toEqual([
      pinned,
    ]);
    expect(result.regularWorkspaces.value).toEqual([
      regular,
    ]);
  });
});
