import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

vi.mock("#imports", () => ({
  useLocalStorage: <T>(_key: string, initialValue: T) =>
    shallowRef(structuredClone(initialValue)),
}));

import useWorkspacesOrderStore from "~~/app/stores/workspaces/order.js";

function workspace(id: string, pinned: boolean): WorkspaceBase {
  return {
    id,
    baseSettings: {
      pinned,
    },
  } as WorkspaceBase;
}

describe("workspaces order store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("resolves the group containing a workspace", () => {
    const store = useWorkspacesOrderStore();
    store.order = {
      pinned: [
        "pinned-id",
      ],
      regular: [
        "regular-id",
      ],
    };

    expect(store.groupOf("pinned-id")).toBe("pinned");
    expect(store.groupOf("regular-id")).toBe("regular");
    expect(store.groupOf("missing-id")).toBeNull();
  });

  it("keeps stored order when reconciling an unloaded empty list", () => {
    const store = useWorkspacesOrderStore();
    store.order = {
      pinned: [
        "pinned-id",
      ],
      regular: [
        "regular-id",
      ],
    };

    store.reconcile([]);

    expect(store.order).toEqual({
      pinned: [
        "pinned-id",
      ],
      regular: [
        "regular-id",
      ],
    });
  });

  it("removes missing ids, appends new ids and moves changed groups", () => {
    const store = useWorkspacesOrderStore();
    store.order = {
      pinned: [
        "removed-id",
        "became-regular",
      ],
      regular: [
        "kept-regular",
        "became-pinned",
      ],
    };
    const workspaces = [
      workspace("kept-regular", false),
      workspace("became-pinned", true),
      workspace("became-regular", false),
      workspace("new-pinned", true),
      workspace("new-regular", false),
    ] as WorkspacesGetResponse;

    store.reconcile(workspaces);

    expect(store.order).toEqual({
      pinned: [
        "became-pinned",
        "new-pinned",
      ],
      regular: [
        "kept-regular",
        "became-regular",
        "new-regular",
      ],
    });
  });

  it("moves a workspace forward and backward within its group", () => {
    const store = useWorkspacesOrderStore();
    store.order = {
      pinned: [],
      regular: [
        "a",
        "b",
        "c",
      ],
    };

    store.moveWithinGroup("a", 3);
    expect(store.order.regular).toEqual([
      "b",
      "c",
      "a",
    ]);

    store.moveWithinGroup("a", 0);
    expect(store.order.regular).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  it("does nothing when moving an unknown workspace", () => {
    const store = useWorkspacesOrderStore();
    store.order = {
      pinned: [],
      regular: [
        "a",
      ],
    };

    store.moveWithinGroup("missing", 0);

    expect(store.order.regular).toEqual([
      "a",
    ]);
  });

  it("moves workspaces between groups and clamps target indexes", () => {
    const store = useWorkspacesOrderStore();
    store.order = {
      pinned: [
        "pinned",
      ],
      regular: [
        "regular",
      ],
    };

    store.moveToGroup("regular", "pinned", 20);
    store.moveToGroup("new", "regular", -5);

    expect(store.order).toEqual({
      pinned: [
        "pinned",
        "regular",
      ],
      regular: [
        "new",
      ],
    });
  });

  it("resets both order groups", () => {
    const store = useWorkspacesOrderStore();
    store.order = {
      pinned: [
        "pinned",
      ],
      regular: [
        "regular",
      ],
    };

    store.reset();

    expect(store.order).toEqual({
      pinned: [],
      regular: [],
    });
  });
});
