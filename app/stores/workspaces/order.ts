import { defineStore } from "pinia";
import { useLocalStorage } from "#imports";

import type {
  WorkspaceOrderGroup,
  WorkspacesOrder,
} from "~/types/workspaces/order.ts";
import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

import { WORKSPACES_ORDER_STORAGE_KEY } from "~/constants/workspaces/storageKeys.ts";

/**
 * Workspaces display order state.
 *
 * @description
 * Holds the user-defined display order of workspace tabs in two id lists
 * (pinned and regular). The state is persisted to localStorage and never
 * expires; it is reconciled with the actual workspaces list whenever the
 * list changes (workspaces added, removed or their `pinned` flag changed)
 */
const useWorkspacesOrderStore = defineStore("workspacesOrder", () => {
  const order = useLocalStorage<WorkspacesOrder>(
    WORKSPACES_ORDER_STORAGE_KEY,
    {
      pinned: [],
      regular: [],
    },
    {
      deep: true,
    },
  );

  /**
   * Group of the stored order the workspace id belongs to
   *
   * @param id - Id of the workspace to resolve the group of
   *
   * @return The group holding the id, or `null` when the id is not stored yet
   */
  function groupOf(id: WorkspaceBase["id"]): WorkspaceOrderGroup | null {
    if (order.value.pinned.includes(id)) {
      return "pinned";
    }
    if (order.value.regular.includes(id)) {
      return "regular";
    }
    return null;
  }

  /**
   * Synchronize the stored order with the actual workspaces list
   *
   * @description
   * Removes ids of workspaces that no longer exist, appends new workspaces to
   * the end of their group and moves ids between the groups when the `pinned`
   * flag changed elsewhere (e.g. via the "more" menu switcher). Every change
   * is written back to localStorage automatically by `useLocalStorage`.
   * An empty list means the workspaces are not loaded yet (the store starts
   * empty before the first fetch), not that everything was deleted — it must
   * not wipe the stored order
   *
   * @param workspaces - Current workspaces list
   */
  function reconcile(workspaces: WorkspacesGetResponse) {
    if (workspaces.length === 0) {
      return;
    }

    const existingIds = new Set(workspaces.map((w) => w.id));

    const pinnedIds = order.value.pinned.filter((id) => existingIds.has(id));
    const regularIds = order.value.regular.filter((id) => existingIds.has(id));

    const keptIds = new Set([
      ...pinnedIds,
      ...regularIds,
    ]);

    for (const workspace of workspaces) {
      const targetList = workspace.baseSettings.pinned ? pinnedIds : regularIds;

      if (keptIds.has(workspace.id)) {
        // Move the id between the groups when the `pinned` flag changed on
        // the server (e.g. via the "more" menu switcher): to the end of its
        // new group, preserving the rest of the stored order
        const sourceList = targetList === pinnedIds ? regularIds : pinnedIds;
        const sourceIndex = sourceList.indexOf(workspace.id);
        if (sourceIndex !== -1) {
          sourceList.splice(sourceIndex, 1);
          targetList.push(workspace.id);
        }
        continue;
      }

      targetList.push(workspace.id);
      keptIds.add(workspace.id);
    }

    order.value = {
      pinned: pinnedIds,
      regular: regularIds,
    };
  }

  /**
   * Move the workspace within its group
   *
   * @description
   * The workspace is removed from its current position and inserted at the
   * target index; indexes are normalized so removing the item before the
   * target position does not shift the target
   *
   * @param id - Id of the workspace to move
   * @param targetIndex - Target position index within the group
   */
  function moveWithinGroup(id: WorkspaceBase["id"], targetIndex: number) {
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
   * Move the workspace into another group at the target index
   *
   * @description
   * Used when the user drags a workspace across the divider or drops it onto
   * the other group: the id is removed from its current group and inserted
   * into the target group at the target index (out-of-range indexes are
   * clamped, so dropping "after the last item" appends to the end)
   *
   * @param id - Id of the workspace to move
   * @param group - Target group
   * @param targetIndex - Target position index within the target group
   */
  function moveToGroup(
    id: WorkspaceBase["id"],
    group: WorkspaceOrderGroup,
    targetIndex: number,
  ) {
    const currentGroup = groupOf(id);
    if (currentGroup === group) {
      moveWithinGroup(id, targetIndex);
      return;
    }

    const nextOrder: WorkspacesOrder = {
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

export default useWorkspacesOrderStore;
