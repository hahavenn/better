import { defineStore } from "pinia";
import { computed, shallowRef } from "#imports";

import type { Toast, ToastData } from "~/types/toast/toast.ts";

import useUserSettingsStateStore from "~/stores/userSettings/state.ts";

/**
 * Default toast lifetime in milliseconds
 */
const DEFAULT_DURATION = 8000;

/**
 * Toast notifications queue state.
 *
 * @description
 * Holds the queue of toasts to display. The host component renders at most
 * a few of them at once, the rest wait in the queue until the visible ones
 * are dismissed
 */
const useToastsStore = defineStore("toasts", () => {
  const _toasts = shallowRef<Toast[]>([]);

  /**
   * Counter of the toast ids issued by this store instance
   *
   * @description
   * Toasts live only within the current session, so a plain incrementing id
   * is enough to key them — no need for a globally unique identifier
   */
  let idCounter = 0;

  /**
   * Read-only toast queue
   */
  const toasts = computed(() => _toasts.value);

  /**
   * Add a toast to the queue
   *
   * @description
   * Identical toasts (same type, title and description) are deduplicated: a
   * repeated one is not enqueued again and the already queued toast is
   * returned instead, so simultaneous failures (e.g. two parallel requests)
   * do not stack duplicate notifications
   *
   * @param data - Toast content and options
   *
   * @return The created or already queued identical toast, or `null` when disabled by user settings
   */
  function show(data: ToastData): Toast | null {
    const userSettings = useUserSettingsStateStore().settings;
    if (
      (data.type === "info" && !userSettings.infoToastsEnabled) ||
      (data.type === "success" && !userSettings.successToastsEnabled)
    ) {
      return null;
    }

    const title = data.title ?? null;

    const existingToast = _toasts.value.find(
      (queuedToast) =>
        queuedToast.type === data.type &&
        queuedToast.description === data.description &&
        queuedToast.title === title,
    );
    if (existingToast) {
      return existingToast;
    }

    idCounter += 1;

    const toast: Toast = {
      id: String(idCounter),

      description: data.description,
      title,
      type: data.type,

      duration: data.duration ?? DEFAULT_DURATION,
    };

    _toasts.value = [
      ..._toasts.value,
      toast,
    ];

    return toast;
  }

  /**
   * Remove a toast from the queue by id
   *
   * @param id - Id of the toast to remove
   */
  function dismiss(id: Toast["id"]) {
    _toasts.value = _toasts.value.filter((toast) => toast.id !== id);
  }

  /**
   * Reset the queue state
   */
  function reset() {
    _toasts.value = [];
  }

  return {
    dismiss,
    reset,
    show,
    toasts,
  };
});

export default useToastsStore;
