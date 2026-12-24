/**
 * Tests for spaces.
 *
 * @module-tag spaces
 */
import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { shallowRef } from "vue";

import type { SpacesGetResponse } from "~~/shared/apiResponses/spaces/get.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";

vi.mock("#imports", () => ({
  useLocalStorage: <T>(_key: string, initialValue: T) =>
    shallowRef(structuredClone(initialValue)),
}));

import useSpacesOrderStore from "~~/app/stores/spaces/order.js";

function space(id: string, pinned: boolean): SpaceBase {
  return {
    id,
    baseSettings: {
      deleteRequiresPassword: false,
      pinned,
    },
  } as SpaceBase;
}

describe("spaces order store", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it("resolves the group containing a space", () => {
    const store = useSpacesOrderStore();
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
    const store = useSpacesOrderStore();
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

  it("retains known archived positions and appends unknown ones only on restore", () => {
    const store = useSpacesOrderStore();
    const archivedAt = "2026-01-01T00:00:00.000Z";
    const known = {
      ...space("known", true),
      archivedAt,
    };
    const unknown = {
      ...space("unknown", true),
      archivedAt,
    };
    const other = space("other", true);
    store.order = {
      pinned: [
        "known",
        "other",
      ],
      regular: [],
    };
    store.reconcile([
      unknown,
      known,
      other,
    ]);
    expect(store.order.pinned).toEqual([
      "known",
      "other",
    ]);
    store.reconcile([
      {
        ...unknown,
        archivedAt: null,
      },
      {
        ...known,
        archivedAt: null,
      },
      other,
    ]);
    expect(store.order.pinned).toEqual([
      "known",
      "other",
      "unknown",
    ]);
  });

  it("removes missing ids, appends new ids and moves changed groups", () => {
    const store = useSpacesOrderStore();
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
    const spaces = [
      space("kept-regular", false),
      space("became-pinned", true),
      space("became-regular", false),
      space("new-pinned", true),
      space("new-regular", false),
    ] as SpacesGetResponse;

    store.reconcile(spaces);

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

  it("moves a space forward and backward within its group", () => {
    const store = useSpacesOrderStore();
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

  it("does nothing when moving an unknown space", () => {
    const store = useSpacesOrderStore();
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

  it("moves spaces between groups and clamps target indexes", () => {
    const store = useSpacesOrderStore();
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
    const store = useSpacesOrderStore();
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
