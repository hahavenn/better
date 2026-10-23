import { type ComputedRef, computed } from "#imports";

import type { SpaceBase, SpaceFull } from "~~/shared/types/spaces/core";

import useActiveSpaceStore from "~/stores/spaces/active.ts";
import useSpacesStore from "~/stores/spaces/index.ts";

/**
 * Resolve the active space object from its id
 *
 * @description
 * Selector over the stores: holds no state of its own, combines the id from
 * `useActiveSpaceStore` with the full space data and the spaces
 * list from `useSpacesStore`. The full space (with `values` and
 * `settings`) is returned when it is loaded and matches the active id;
 * otherwise the base space from the list is returned as a fallback (so
 * the header and tabs do not flicker while the full data is loading)
 *
 * @return `activeSpace` - Full active space when loaded, base active
 * space as a fallback, or `null` when there is no active id or the
 * space is missing from the list
 */
export default function (): ComputedRef<SpaceFull | SpaceBase | null> {
  const spacesStore = useSpacesStore();
  const activeSpaceStore = useActiveSpaceStore();

  const activeSpace = computed<SpaceFull | SpaceBase | null>(() => {
    const full = spacesStore.fullSpace;
    if (full && full.id === activeSpaceStore.activeId) {
      return full;
    }

    return (
      spacesStore.spaces.find(
        (space) => space.id === activeSpaceStore.activeId,
      ) ?? null
    );
  });

  return activeSpace;
}
