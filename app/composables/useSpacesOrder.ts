import { type ComputedRef, computed, watch } from "#imports";

import type { SpaceBase } from "~~/shared/types/spaces/core";

import useSpacesStore from "~/stores/spaces/index.ts";
import useSpacesOrderStore from "~/stores/spaces/order.ts";

/**
 * Spaces in the user-defined display order
 *
 * @description
 * Selector over the stores: holds no state of its own, combines the
 * spaces list from `useSpacesStore` with the order ids from
 * `useSpacesOrderStore`. The stored order is reconciled with the list
 * on every change (and right away when the list is already loaded), so the
 * groups always cover exactly the existing spaces. New spaces are
 * appended to the end of their group, removed ones are dropped from the
 * order
 *
 * @return Object with `pinnedSpaces` and `regularSpaces` — the
 * spaces of each group ordered by the stored order
 */
export default function (): {
  pinnedSpaces: ComputedRef<SpaceBase[]>;
  regularSpaces: ComputedRef<SpaceBase[]>;
} {
  const spacesStore = useSpacesStore();
  const orderStore = useSpacesOrderStore();

  watch(
    () => spacesStore.spaces,
    (spaces) => {
      orderStore.reconcile(spaces);
    },
    {
      immediate: true,
    },
  );

  const pinnedSpaces = computed<SpaceBase[]>(() => {
    const byId = new Map(
      spacesStore.spaces.map((w) => [
        w.id,
        w,
      ]),
    );

    return orderStore.order.pinned.flatMap((id) => {
      const space = byId.get(id);
      return space
        ? [
            space,
          ]
        : [];
    });
  });

  const regularSpaces = computed<SpaceBase[]>(() => {
    const byId = new Map(
      spacesStore.spaces.map((w) => [
        w.id,
        w,
      ]),
    );

    return orderStore.order.regular.flatMap((id) => {
      const space = byId.get(id);
      return space
        ? [
            space,
          ]
        : [];
    });
  });

  return {
    pinnedSpaces,
    regularSpaces,
  };
}
