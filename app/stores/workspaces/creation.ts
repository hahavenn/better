import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type { WorkspaceCreationPreset } from "~/types/workspaces/creation.js";

const useWorkspaceCreationStore = defineStore("workspaceCreation", () => {
  const _preset = shallowRef<WorkspaceCreationPreset | null>(null);

  const preset = computed(() => _preset.value);

  /**
   * Store temporary type-specific values for workspace creation.
   *
   * @param value - Creation preset prepared by the owning workspace type
   */
  function setPreset(value: WorkspaceCreationPreset) {
    _preset.value = value;
  }

  /**
   * Clear the temporary creation preset.
   */
  function reset() {
    _preset.value = null;
  }

  return {
    preset,
    reset,
    setPreset,
  };
});

export default useWorkspaceCreationStore;
