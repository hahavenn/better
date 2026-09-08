import { defineStore } from "pinia";
import { shallowRef } from "vue";

import type { WorkspaceBase } from "~~/shared/types/workspaces/core.ts";

/**
 * Active workspace id state.
 *
 * @description
 * Holds only the id. The workspace object itself is resolved from the
 * workspaces store via `useActiveWorkspace()` composable to avoid
 * a circular import between the stores
 */
const useActiveWorkspaceStore = defineStore("activeWorkspace", () => {
  const activeId = shallowRef<WorkspaceBase["id"] | null>(null);

  function setActive(id: WorkspaceBase["id"] | null) {
    activeId.value = id;
  }

  function reset() {
    activeId.value = null;
  }

  return {
    activeId,
    setActive,
    reset,
  };
});
export default useActiveWorkspaceStore;
