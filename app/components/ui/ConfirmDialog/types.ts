import type { UiDialogRole } from "~/components/ui/Dialog/types";

export type UiConfirmDialogProps = {
  cancelLabel: string;

  confirmLabel: string;

  /**
   * Dialog description text, referenced by `aria-describedby`
   */
  description?: string;

  /**
   * Apply the `red` palette to the confirm button
   *
   * @description
   * Use for destructive confirm actions (e.g. deletion)
   */
  danger?: boolean;

  role?: UiDialogRole;

  /**
   * Dialog title, referenced by `aria-labelledby`
   */
  title: string;
};
