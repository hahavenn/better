import type { UiDialogRole } from "~/components/ui/Dialog/types";

/**
 * Confirmation action variants.
 *
 * @description
 * Danger uses red and confirm uses green independently of the thematic
 * palette.
 */
type UiConfirmDialogType = "danger" | "confirm";

export type UiConfirmDialogProps = {
  cancelLabel: string;

  confirmLabel: string;

  /**
   * Semantic action-log target forwarded to the confirm button
   */
  confirmActionLog?: string;

  /**
   * Dialog description text, referenced by `aria-describedby`
   */
  description?: string;

  /**
   * Loading state of the confirmed action
   *
   * @description
   * Shows the loader on the confirm button, disables the cancel button and
   * blocks closing the dialog until the action is finished
   */
  isLoading?: boolean | undefined;

  /**
   * Semantic variant of the confirm button
   */
  type?: UiConfirmDialogType;

  role?: UiDialogRole;

  /**
   * Dialog title, referenced by `aria-labelledby`
   */
  title: string;
};
