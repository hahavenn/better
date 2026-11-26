import { defineStore } from "pinia";
import { shallowRef } from "#imports";

import useRequestsStore from "~/stores/requests.js";

/**
 * Coordinate one-time handling of an expired or invalidated user session
 */
const useSessionLifecycleStore = defineStore("sessionLifecycle", () => {
  const isEnding = shallowRef(false);
  const requests = useRequestsStore();

  /**
   * Request centralized session cleanup once
   */
  function end() {
    if (isEnding.value) {
      return;
    }

    isEnding.value = true;
    requests.stop();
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
