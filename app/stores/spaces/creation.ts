import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type {
  SpaceCreationPostAction,
  SpaceCreationPreset,
} from "~/types/spaces/creation.js";

const useSpaceCreationStore = defineStore("spaceCreation", () => {
  const _preset = shallowRef<SpaceCreationPreset | null>(null);
  const _postAction = shallowRef<SpaceCreationPostAction | null>(null);

  const preset = computed(() => _preset.value);
  const postAction = computed(() => _postAction.value);

  /**
   * Store temporary type-specific values for space creation.
   *
   * @param value - Creation preset prepared by the owning space type
   */
  function setPreset(value: SpaceCreationPreset) {
    _postAction.value = null;
    _preset.value = value;
  }

  /**
   * Store an opaque type-owned action to perform after space creation.
   *
   * @param value - Target space type and type-owned action data
   */
  function setPostAction(value: SpaceCreationPostAction) {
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

export default useSpaceCreationStore;
