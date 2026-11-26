import { defineStore } from "pinia";
import { onScopeDispose, shallowRef } from "vue";

/**
 * Own browser requests for one application and session generation.
 *
 * @description
 * Keep the controller outside serialized Pinia state. Its signal also owns
 * response-body consumption after fetch has returned response headers.
 */
const useRequestsStore = defineStore("requests", () => {
  const isBlocked = shallowRef(false);
  let controller = new AbortController();

  /**
   * Capture the current request generation, including its blocked state.
   *
   * @return Signal that becomes permanently aborted when this generation ends
   */
  function getSignal() {
    return controller.signal;
  }

  /**
   * Cancel active work and prevent new work before session cleanup starts.
   */
  function stop() {
    isBlocked.value = true;
    controller.abort();
  }

  /**
   * Allow fresh work without reviving operations from an earlier generation.
   */
  function resume() {
    if (!isBlocked.value) {
      return;
    }
    controller = new AbortController();
    isBlocked.value = false;
  }

  onScopeDispose(stop);

  return {
    getSignal,
    isBlocked,
    resume,
    stop,
  };
});

export default useRequestsStore;
