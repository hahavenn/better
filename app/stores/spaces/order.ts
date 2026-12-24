import { defineStore } from "pinia";
import { useLocalStorage } from "#imports";

import type { SpaceOrderGroup, SpacesOrder } from "~/types/spaces/order.ts";
import type { SpacesGetResponse } from "~~/shared/apiResponses/spaces/get.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";

import { SPACES_ORDER_STORAGE_KEY } from "~/constants/spaces/storageKeys.ts";

/**
 * Spaces display order state.
 *
 * @description
 * Holds the user-defined display order of space tabs in two id lists
 * (pinned and regular). The state is persisted to localStorage and never
 * expires; it is reconciled with the actual spaces list whenever the
 * list changes (spaces added, removed or their `pinned` flag changed)
 */
const useSpacesOrderStore = defineStore("spacesOrder", () => {
  const order = useLocalStorage<SpacesOrder>(
    SPACES_ORDER_STORAGE_KEY,
    {
      pinned: [],
      regular: [],
    },
    {
      deep: true,
    },
  );

  /**
   * Group of the stored order the space id belongs to
   *
   * @param id - Id of the space to resolve the group of
   *
   * @return The group holding the id, or `null` when the id is not stored yet
   */
  function groupOf(id: SpaceBase["id"]): SpaceOrderGroup | null {
    if (order.value.pinned.includes(id)) {
      return "pinned";
    }
    if (order.value.regular.includes(id)) {
      return "regular";
    }
    return null;
  }

  /**
   * Synchronize the stored order with the actual spaces list
   *
   * @description
   * Removes ids of spaces that no longer exist, appends new spaces to
   * the end of their group and moves ids between the groups when the `pinned`
   * flag changed elsewhere (e.g. via the "more" menu switcher). Every change
   * is written back to localStorage automatically by `useLocalStorage`.
   * An empty list means the spaces are not loaded yet (the store starts
   * empty before the first fetch), not that everything was deleted — it must
   * not wipe the stored order
   *
   * @param spaces - Current spaces list
   */
  function reconcile(spaces: SpacesGetResponse) {
    if (spaces.length === 0) {
      return;
    }

    const existingIds = new Set(spaces.map((w) => w.id));

    const pinnedIds = order.value.pinned.filter((id) => existingIds.has(id));
    const regularIds = order.value.regular.filter((id) => existingIds.has(id));

    const keptIds = new Set([
      ...pinnedIds,
      ...regularIds,
    ]);

    for (const space of spaces) {
      const targetList = space.baseSettings.pinned ? pinnedIds : regularIds;

      if (keptIds.has(space.id)) {
        // Move the id between the groups when the `pinned` flag changed on
        // the server (e.g. via the "more" menu switcher): to the end of its
        // new group, preserving the rest of the stored order
        const sourceList = targetList === pinnedIds ? regularIds : pinnedIds;
        const sourceIndex = sourceList.indexOf(space.id);
        if (sourceIndex !== -1) {
          sourceList.splice(sourceIndex, 1);
          targetList.push(space.id);
        }
        continue;
      }

      // Keep known positions, but assign a missing position only on restore.
      if (space.archivedAt) {
        continue;
      }
      targetList.push(space.id);
      keptIds.add(space.id);
    }

    order.value = {
      pinned: pinnedIds,
      regular: regularIds,
    };
  }

  /**
   * Move the space within its group
   *
   * @description
   * The space is removed from its current position and inserted at the
   * target index; indexes are normalized so removing the item before the
   * target position does not shift the target
   *
   * @param id - Id of the space to move
   * @param targetIndex - Target position index within the group
   */
  function moveWithinGroup(id: SpaceBase["id"], targetIndex: number) {
    const group = groupOf(id);
    if (group === null) {
      return;
    }

    const list = order.value[group];
    const currentIndex = list.indexOf(id);
    if (currentIndex === -1 || currentIndex === targetIndex) {
      return;
    }

    const nextList = [
      ...list,
    ];
    nextList.splice(currentIndex, 1);

    const normalizedIndex =
      currentIndex < targetIndex ? targetIndex - 1 : targetIndex;
    nextList.splice(Math.max(normalizedIndex, 0), 0, id);

    order.value = {
      ...order.value,
      [group]: nextList,
    };
  }

  /**
   * Move the space into another group at the target index
   *
   * @description
   * Used when the user drags a space across the divider or drops it onto
   * the other group: the id is removed from its current group and inserted
   * into the target group at the target index (out-of-range indexes are
   * clamped, so dropping "after the last item" appends to the end)
   *
   * @param id - Id of the space to move
   * @param group - Target group
   * @param targetIndex - Target position index within the target group
   */
  function moveToGroup(
    id: SpaceBase["id"],
    group: SpaceOrderGroup,
    targetIndex: number,
  ) {
    const currentGroup = groupOf(id);
    if (currentGroup === group) {
      moveWithinGroup(id, targetIndex);
      return;
    }

    const nextOrder: SpacesOrder = {
      pinned: [
        ...order.value.pinned,
      ],
      regular: [
        ...order.value.regular,
      ],
    };

    const sourceList = nextOrder[currentGroup ?? "regular"];
    const sourceIndex = sourceList.indexOf(id);
    if (sourceIndex !== -1) {
      sourceList.splice(sourceIndex, 1);
    }

    const targetList = nextOrder[group];
    targetList.splice(
      Math.min(Math.max(targetIndex, 0), targetList.length),
      0,
      id,
    );

    order.value = nextOrder;
  }

  /**
   * Reset the order state
   */
  function reset() {
    order.value = {
      pinned: [],
      regular: [],
    };
  }

  return {
    order,
    groupOf,
    moveWithinGroup,
    moveToGroup,
    reconcile,
    reset,
  };
});

export default useSpacesOrderStore;
