import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type {
  WorkspaceCreationPostAction,
  WorkspaceCreationPreset,
} from "~/types/workspaces/creation.js";

const useWorkspaceCreationStore = defineStore("workspaceCreation", () => {
  const _preset = shallowRef<WorkspaceCreationPreset | null>(null);
  const _postAction = shallowRef<WorkspaceCreationPostAction | null>(null);

  const preset = computed(() => _preset.value);
  const postAction = computed(() => _postAction.value);

  /**
   * Store temporary type-specific values for workspace creation.
   *
   * @param value - Creation preset prepared by the owning workspace type
   */
  function setPreset(value: WorkspaceCreationPreset) {
    _postAction.value = null;
    _preset.value = value;
  }

  /**
   * Store an opaque type-owned action to perform after workspace creation.
   *
   * @param value - Target workspace type and type-owned action data
   */
  function setPostAction(value: WorkspaceCreationPostAction) {
    _preset.value = null;
    _postAction.value = value;
  }

  /**
   * Clear the temporary creation preset.
   */
  function reset() {
    _postAction.value = null;
    _preset.value = null;
  }

  return {
    postAction,
    preset,
    reset,
    setPostAction,
    setPreset,
  };
});

export default useWorkspaceCreationStore;
