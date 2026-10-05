import { type ComputedRef, computed, watch } from "#imports";

import type { WorkspaceBase } from "~~/shared/types/workspaces/core.ts";

import useWorkspacesStore from "~/stores/workspaces/index.ts";
import useWorkspacesOrderStore from "~/stores/workspaces/order.ts";

/**
 * Workspaces in the user-defined display order
 *
 * @description
 * Selector over the stores: holds no state of its own, combines the
 * workspaces list from `useWorkspacesStore` with the order ids from
 * `useWorkspacesOrderStore`. The stored order is reconciled with the list
 * on every change (and right away when the list is already loaded), so the
 * groups always cover exactly the existing workspaces. New workspaces are
 * appended to the end of their group, removed ones are dropped from the
 * order
 *
 * @return Object with `pinnedWorkspaces` and `regularWorkspaces` — the
 * workspaces of each group ordered by the stored order
 */
export default function (): {
  pinnedWorkspaces: ComputedRef<WorkspaceBase[]>;
  regularWorkspaces: ComputedRef<WorkspaceBase[]>;
} {
  const workspacesStore = useWorkspacesStore();
  const orderStore = useWorkspacesOrderStore();

  watch(
    () => workspacesStore.workspaces,
    (workspaces) => {
      orderStore.reconcile(workspaces);
    },
    {
      immediate: true,
    },
  );

  const pinnedWorkspaces = computed<WorkspaceBase[]>(() => {
    const byId = new Map(
      workspacesStore.workspaces.map((w) => [
        w.id,
        w,
      ]),
    );

    return orderStore.order.pinned.flatMap((id) => {
      const workspace = byId.get(id);
      return workspace
        ? [
            workspace,
          ]
        : [];
    });
  });

  const regularWorkspaces = computed<WorkspaceBase[]>(() => {
    const byId = new Map(
      workspacesStore.workspaces.map((w) => [
        w.id,
        w,
      ]),
    );

    return orderStore.order.regular.flatMap((id) => {
      const workspace = byId.get(id);
      return workspace
        ? [
            workspace,
          ]
        : [];
    });
  });

  return {
    pinnedWorkspaces,
    regularWorkspaces,
  };
}
