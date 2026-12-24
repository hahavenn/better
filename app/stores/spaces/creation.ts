import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type {
  SpaceCreationPostAction,
  SpaceCreationPreset,
} from "~/types/spaces/creation.js";

const useSpaceCreationStore = defineStore("spaceCreation", () => {
  const isOpen = shallowRef(false);
  const _preset = shallowRef<SpaceCreationPreset | null>(null);
  const _postAction = shallowRef<SpaceCreationPostAction | null>(null);

  const preset = computed(() => _preset.value);
  const postAction = computed(() => _postAction.value);

  /**
   * Open creation with temporary type-specific values.
   *
   * @param value - Creation preset prepared by the owning space type
   */
  function setPreset(value: SpaceCreationPreset) {
    _postAction.value = null;
    _preset.value = value;
    isOpen.value = true;
  }

  /**
   * Open creation with a type-owned action to run after success.
   *
   * @param value - Target space type and type-owned action data
   */
  function setPostAction(value: SpaceCreationPostAction) {
    _preset.value = null;
    _postAction.value = value;
    isOpen.value = true;
  }

  /**
   * Open a blank creation form.
   */
  function open() {
    reset();
    isOpen.value = true;
  }

  /**
   * Close creation and release any temporary payload.
   */
  function reset() {
    isOpen.value = false;
    _postAction.value = null;
    _preset.value = null;
  }

  return {
    isOpen,
    open,
    postAction,
    preset,
    reset,
    setPostAction,
    setPreset,
  };
});

export default useSpaceCreationStore;
