/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick, shallowRef } from "vue";

const { activeStore, orderStore, spacesStore } = vi.hoisted(() => ({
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
  spacesStore: {
    archivedSpaces: [
      {
        id: "archived",
      },
    ],
    fetch: vi.fn(),
    fetchFull: vi.fn(),
    update: vi.fn(),
    spaces: [] as {
      baseSettings: {
        deleteRequiresPassword: boolean;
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

vi.mock("~~/app/stores/spaces/active.ts", () => ({
  default: () => activeStore,
}));

vi.mock("~~/app/stores/spaces/index.ts", () => ({
  default: () => spacesStore,
}));

vi.mock("~~/app/stores/spaces/order.ts", () => ({
  default: () => orderStore,
}));

import useSpacesTabsDragAndDrop from "~/composables/useSpacesTabsDragAndDrop.js";

describe("useSpacesTabsDragAndDrop", () => {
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
    spacesStore.fetch.mockReset().mockResolvedValue({
      ok: true,
    });
    spacesStore.fetchFull.mockReset().mockResolvedValue({
      ok: true,
    });
    spacesStore.update.mockReset().mockResolvedValue({
      ok: true,
    });
    spacesStore.spaces = [
      {
        baseSettings: {
          deleteRequiresPassword: false,
          pinned: false,
        },
        id: "active-id",
      },
    ];
    vi.stubGlobal("document", {
      getElementById: vi.fn(() => null),
    });
  });

  it("moves the active space within its group", async () => {
    const drag = useSpacesTabsDragAndDrop({
      clearUnpinHover: vi.fn(),
      tablistRef: shallowRef(null),
    });

    await drag.onReorderKeydown("ArrowRight");

    expect(orderStore.moveWithinGroup).toHaveBeenCalledWith("active-id", 2);
    expect(spacesStore.update).not.toHaveBeenCalled();
  });

  it("skips archived tabs while reordering visible neighbors", async () => {
    const drag = useSpacesTabsDragAndDrop({
      clearUnpinHover: vi.fn(),
      tablistRef: shallowRef(null),
    });
    orderStore.order.regular = [
      "active-id",
      "archived",
      "next-id",
    ];
    await drag.onReorderKeydown("ArrowRight");
    expect(orderStore.moveWithinGroup).toHaveBeenCalledWith("active-id", 3);
  });

  it("pins a regular space when moving left across the boundary", async () => {
    orderStore.order = {
      pinned: [
        "pinned-id",
      ],
      regular: [
        "active-id",
      ],
    };
    const clearUnpinHover = vi.fn();
    const drag = useSpacesTabsDragAndDrop({
      clearUnpinHover,
      tablistRef: shallowRef(null),
    });

    await drag.onReorderKeydown("ArrowLeft");

    expect(clearUnpinHover).toHaveBeenCalledTimes(1);
    expect(spacesStore.update).toHaveBeenCalledWith("active-id", {
      baseSettings: {
        pinned: true,
      },
    });
    expect(orderStore.moveToGroup).toHaveBeenCalledWith(
      "active-id",
      "pinned",
      1,
    );
    expect(spacesStore.fetch).toHaveBeenCalledWith(undefined, {
      onError: "warning",
    });
    expect(spacesStore.fetchFull).toHaveBeenCalledWith("active-id", {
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
    spacesStore.update.mockResolvedValue({
      error: {
        code: 500,
        message: "failure",
      },
      ok: false,
    });
    const drag = useSpacesTabsDragAndDrop({
      clearUnpinHover: vi.fn(),
      tablistRef: shallowRef(null),
    });

    await drag.onReorderKeydown("ArrowLeft");

    expect(orderStore.moveToGroup).not.toHaveBeenCalled();
    expect(spacesStore.fetch).not.toHaveBeenCalled();
    expect(spacesStore.fetchFull).not.toHaveBeenCalled();
  });

  it("does nothing without an active space", async () => {
    activeStore.activeId = null;
    const drag = useSpacesTabsDragAndDrop({
      clearUnpinHover: vi.fn(),
      tablistRef: shallowRef(null),
    });

    await drag.onReorderKeydown("ArrowRight");

    expect(orderStore.moveWithinGroup).not.toHaveBeenCalled();
    expect(spacesStore.update).not.toHaveBeenCalled();
  });
});
