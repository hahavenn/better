import { shallowRef } from "vue";

import useContextMode from "~/composables/useContextMode.js";
import useSelection from "~/composables/useSelection.js";

/**
 * Adapt a local selection to the application's exclusive context.
 *
 * @description
 * The feature owns pending state. User-driven context switching waits for
 * that operation; successful actions and lifecycle resets may force release.
 *
 * @return Selection operations, context state and the feature's pending flag
 */
export default function () {
  const selection = useSelection();
  const isPending = shallowRef(false);
  const mode = useContextMode({
    canClose: () => !isPending.value,
    onClose: () => {
      selection.reset();
      isPending.value = false;
    },
  });

  function activate(): boolean {
    if (!mode.activate()) {
      return false;
    }
    selection.activate();
    return true;
  }

  function reset() {
    mode.reset();
    selection.reset();
    isPending.value = false;
  }

  return {
    ...selection,
    isActive: mode.isActive,
    isPending,
    activate,
    capture: mode.capture,
    close: mode.close,
    reset,
  };
}
