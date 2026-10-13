import type { Toast, ToastData } from "~/types/toast/toast.ts";

import useToastsStore from "~/stores/toasts/index.ts";

/**
 * Imperative API for toast notifications
 *
 * @description
 * Stateless wrapper over the toasts store: holds no state of its own, so it
 * can be used from anywhere (components, stores, utils) without leaking
 * state between SSR requests
 *
 * @return `show` - enqueue a toast, `dismiss` - remove a toast by id
 */
export default function (): {
  show: (data: ToastData) => Toast | null;
  dismiss: (id: Toast["id"]) => void;
} {
  const toastsStore = useToastsStore();

  return {
    show: (data) => toastsStore.show(data),
    dismiss: (id) => toastsStore.dismiss(id),
  };
}
