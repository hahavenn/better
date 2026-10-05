import type { Toast } from "~/types/toast/toast.ts";

/**
 * Props of `UiToast`: the toast entity without its identity
 */
export type UiToastProps = Omit<Toast, "id">;
