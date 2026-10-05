import { type ComputedRef, computed } from "#imports";

import type {
  WorkspaceBase,
  WorkspaceFull,
} from "~~/shared/types/workspaces/core.ts";

import useActiveWorkspaceStore from "~/stores/workspaces/active.ts";
import useWorkspacesStore from "~/stores/workspaces/index.ts";

/**
 * Resolve the active workspace object from its id
 *
 * @description
 * Selector over the stores: holds no state of its own, combines the id from
 * `useActiveWorkspaceStore` with the full workspace data and the workspaces
 * list from `useWorkspacesStore`. The full workspace (with `values` and
 * `settings`) is returned when it is loaded and matches the active id;
 * otherwise the base workspace from the list is returned as a fallback (so
 * the header and tabs do not flicker while the full data is loading)
 *
 * @return `activeWorkspace` - Full active workspace when loaded, base active
 * workspace as a fallback, or `null` when there is no active id or the
 * workspace is missing from the list
 */
export default function (): ComputedRef<WorkspaceFull | WorkspaceBase | null> {
  const workspacesStore = useWorkspacesStore();
  const activeWorkspaceStore = useActiveWorkspaceStore();

  const activeWorkspace = computed<WorkspaceFull | WorkspaceBase | null>(() => {
    const full = workspacesStore.fullWorkspace;
    if (full && full.id === activeWorkspaceStore.activeId) {
      return full;
    }

    return (
      workspacesStore.workspaces.find(
        (workspace) => workspace.id === activeWorkspaceStore.activeId,
      ) ?? null
    );
  });

  return activeWorkspace;
}
