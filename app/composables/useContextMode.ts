import { computed, onScopeDispose, shallowRef } from "vue";

import type { ContextModeOptions } from "~/types/contextMode.js";

import useContextModeStore from "~/stores/contextMode.js";

/**
 * Bind explicit mode activations to the caller's scope.
 *
 * @param options - Feature cleanup, close guard and optional nested Escape
 * @return Mode state and guarded or forced completion operations
 */
export default function (options: ContextModeOptions) {
  const store = useContextModeStore();
  const owner = shallowRef<symbol | null>(null);
  let disposed = false;
  const isActive = computed(
    () => owner.value !== null && store.activeOwner === owner.value,
  );

  function activate(): boolean {
    if (disposed) {
      return false;
    }
    const activation =
      (isActive.value ? owner.value : null) ?? Symbol("contextMode");
    if (
      !store.activate({
        ...options,
        owner: activation,
        onClose: () => {
          if (owner.value === activation) {
            owner.value = null;
          }
          options.onClose();
        },
      })
    ) {
      return false;
    }
    owner.value = activation;
    return true;
  }

  function close(): boolean {
    return owner.value !== null && store.close(owner.value);
  }

  function reset() {
    const activation = owner.value;
    if (activation !== null) {
      store.close(activation, true);
      if (owner.value === activation) {
        owner.value = null;
      }
    }
  }

  /**
   * Capture ownership before asynchronous feature work begins.
   *
   * @return Check that rejects results after closing or replacing this mode
   */
  function capture(): () => boolean {
    const activation = owner.value;
    return () =>
      activation !== null && owner.value === activation && isActive.value;
  }

  onScopeDispose(() => {
    disposed = true;
    reset();
  });

  return {
    isActive,
    activate,
    capture,
    close,
    reset,
  };
}
