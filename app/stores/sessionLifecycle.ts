import { defineStore } from "pinia";
import { shallowRef } from "#imports";

/**
 * Coordinate one-time handling of an expired or invalidated user session
 */
const useSessionLifecycleStore = defineStore("sessionLifecycle", () => {
  const isEnding = shallowRef(false);

  /**
   * Request centralized session cleanup once
   */
  function end() {
    if (isEnding.value) {
      return;
    }

    isEnding.value = true;
  }

  /**
   * Allow a newly authenticated session to be ended in the future
   */
  function reset() {
    isEnding.value = false;
  }

  return {
    end,
    isEnding,
    reset,
  };
});

export default useSessionLifecycleStore;
