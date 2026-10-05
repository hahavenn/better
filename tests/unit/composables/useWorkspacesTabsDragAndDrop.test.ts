import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, shallowRef } from "vue";

const { activeStore, orderStore, workspacesStore } = vi.hoisted(() => ({
  activeStore: {
    activeId: "active-id" as string | null,
  },
  orderStore: {
    groupOf: vi.fn(),
    moveToGroup: vi.fn(),
    moveWithinGroup: vi.fn(),
    order: {
      pinned: [] as string[],
      regular: [] as string[],
    },
  },
  workspacesStore: {
    fetch: vi.fn(),
    fetchFull: vi.fn(),
    update: vi.fn(),
    workspaces: [] as {
      baseSettings: {
        pinned: boolean;
      };
      id: string;
    }[],
  },
}));

vi.mock("#imports", () => ({
  nextTick,
  shallowRef,
}));

vi.mock("~~/app/stores/workspaces/active.ts", () => ({
  default: () => activeStore,
}));

vi.mock("~~/app/stores/workspaces/index.ts", () => ({
  default: () => workspacesStore,
}));

vi.mock("~~/app/stores/workspaces/order.ts", () => ({
  default: () => orderStore,
}));

import useWorkspacesTabsDragAndDrop from "~~/app/composables/useWorkspacesTabsDragAndDrop.js";

describe("useWorkspacesTabsDragAndDrop", () => {
  beforeEach(() => {
    activeStore.activeId = "active-id";
    orderStore.groupOf.mockReset();
    orderStore.moveToGroup.mockReset();
    orderStore.moveWithinGroup.mockReset();
    orderStore.order = {
      pinned: [],
      regular: [
        "active-id",
        "next-id",
      ],
    };
    workspacesStore.fetch.mockReset().mockResolvedValue({
      ok: true,
    });
    workspacesStore.fetchFull.mockReset().mockResolvedValue({
      ok: true,
    });
    workspacesStore.update.mockReset().mockResolvedValue({
      ok: true,
    });
    workspacesStore.workspaces = [
      {
        baseSettings: {
          pinned: false,
        },
        id: "active-id",
      },
    ];
    vi.stubGlobal("document", {
      getElementById: vi.fn(() => null),
    });
  });

  it("moves the active workspace within its group", async () => {
    const drag = useWorkspacesTabsDragAndDrop({
      clearUnpinHover: vi.fn(),
      tablistRef: shallowRef(null),
    });

    await drag.onReorderKeydown("ArrowRight");

    expect(orderStore.moveWithinGroup).toHaveBeenCalledWith("active-id", 2);
    expect(workspacesStore.update).not.toHaveBeenCalled();
  });

  it("pins a regular workspace when moving left across the boundary", async () => {
    orderStore.order = {
      pinned: [
        "pinned-id",
      ],
      regular: [
        "active-id",
      ],
    };
    const clearUnpinHover = vi.fn();
    const drag = useWorkspacesTabsDragAndDrop({
      clearUnpinHover,
      tablistRef: shallowRef(null),
    });

    await drag.onReorderKeydown("ArrowLeft");

    expect(clearUnpinHover).toHaveBeenCalledTimes(1);
    expect(workspacesStore.update).toHaveBeenCalledWith("active-id", {
      baseSettings: {
        pinned: true,
      },
    });
    expect(orderStore.moveToGroup).toHaveBeenCalledWith(
      "active-id",
      "pinned",
      1,
    );
    expect(workspacesStore.fetch).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
    expect(workspacesStore.fetchFull).toHaveBeenCalledWith("active-id", {
      onError: "warning",
    });
  });

  it("keeps local order unchanged when cross-group update fails", async () => {
    orderStore.order = {
      pinned: [],
      regular: [
        "active-id",
      ],
    };
    workspacesStore.update.mockResolvedValue({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const drag = useWorkspacesTabsDragAndDrop({
      clearUnpinHover: vi.fn(),
      tablistRef: shallowRef(null),
    });

    await drag.onReorderKeydown("ArrowLeft");

    expect(orderStore.moveToGroup).not.toHaveBeenCalled();
    expect(workspacesStore.fetch).not.toHaveBeenCalled();
    expect(workspacesStore.fetchFull).not.toHaveBeenCalled();
  });

  it("does nothing without an active workspace", async () => {
    activeStore.activeId = null;
    const drag = useWorkspacesTabsDragAndDrop({
      clearUnpinHover: vi.fn(),
      tablistRef: shallowRef(null),
    });

    await drag.onReorderKeydown("ArrowRight");

    expect(orderStore.moveWithinGroup).not.toHaveBeenCalled();
    expect(workspacesStore.update).not.toHaveBeenCalled();
  });
});
