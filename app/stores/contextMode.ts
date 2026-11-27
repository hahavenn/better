import { defineStore } from "pinia";
import { computed, shallowRef } from "vue";

import type { ContextMode } from "~/types/contextMode.js";

/**
 * Coordinate the application's single active contextual mode.
 *
 * @description
 * Features activate explicitly and retain responsibility for their state.
 * Reset detaches the owner before invoking cleanup so stale releases cannot
 * close its replacement. Session reset also releases captured callbacks.
 */
const useContextModeStore = defineStore("contextMode", () => {
  // Callbacks belong to this store instance and never enter serialized state.
  let active: ContextMode | null = null;
  const activeOwner = shallowRef<symbol | null>(null);
  const isBlocked = computed(
    () => activeOwner.value !== null && active?.canClose?.() === false,
  );

  /**
   * Release only the matching owner.
   *
   * @param owner - Activation being closed
   * @param force - Ignore interaction guards at a lifecycle boundary
   * @return Whether the owner was released
   */
  function close(owner: symbol, force = false): boolean {
    const context = active;
    if (
      context?.owner !== owner ||
      (!force && context.canClose?.() === false)
    ) {
      return false;
    }

    active = null;
    activeOwner.value = null;
    context.onClose();
    return true;
  }

  /**
   * Replace the current mode after its guarded completion.
   *
   * @param context - Feature-owned activation and cleanup
   * @return Whether activation was accepted
   */
  function activate(context: ContextMode): boolean {
    const previous = active;
    if (previous?.owner === context.owner) {
      return previous.canClose?.() !== false;
    }
    if (previous && !close(previous.owner)) {
      return false;
    }
    // Cleanup may itself activate a context; never overwrite that owner.
    if (active !== null) {
      return false;
    }

    active = context;
    activeOwner.value = context.owner;
    return true;
  }

  /**
   * Give the active mode exclusive ownership of Escape.
   *
   * @return Whether a mode owned the key, including a blocked close
   */
  function handleEscape(): boolean {
    const context = active;
    if (!context) {
      return false;
    }
    if (context.onEscape?.() !== true && context.canClose?.() !== false) {
      globalThis.betterActionLogger?.add("contextMode.close");
      close(context.owner);
    }
    return true;
  }

  /**
   * Force release on session termination.
   */
  function reset() {
    const owner = activeOwner.value;
    if (owner !== null) {
      close(owner, true);
    }
  }

  return {
    activeOwner,
    isBlocked,
    activate,
    close,
    escape: handleEscape,
    reset,
  };
});

export default useContextModeStore;
