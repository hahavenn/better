import { type ComputedRef, computed } from "#imports";

import type { WorkspaceBase } from "~~/shared/types/workspaces/core.ts";

import useActiveWorkspaceStore from "~/stores/workspaces/active.ts";
import useWorkspacesStore from "~/stores/workspaces/index.ts";

/**
 * Resolve the active workspace object from its id
 *
 * @description
 * Selector over the stores: holds no state of its own, combines the id from
 * `useActiveWorkspaceStore` with the workspaces list from `useWorkspacesStore`
 *
 * @return `activeWorkspace` - Active workspace or `null` when there is no
 * active id or the workspace is missing from the list
 */
export default function (): ComputedRef<WorkspaceBase | null> {
  const workspacesStore = useWorkspacesStore();
  const activeWorkspaceStore = useActiveWorkspaceStore();

  const activeWorkspace = computed<WorkspaceBase | null>(
    () =>
      workspacesStore.workspaces.find(
        (workspace) => workspace.id === activeWorkspaceStore.activeId,
      ) ?? null,
  );

  return activeWorkspace;
}
