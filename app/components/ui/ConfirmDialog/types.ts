import type { UiDialogRole } from "~/components/ui/Dialog/types";

/**
 * Confirm button palette: `danger` - red (destructive actions, e.g. deletion),
 * `confirm` - green (positive confirmations, e.g. saving)
 */
type UiConfirmDialogType = "danger" | "confirm";

export type UiConfirmDialogProps = {
  cancelLabel: string;

  confirmLabel: string;

  /**
   * Dialog description text, referenced by `aria-describedby`
   */
  description?: string;

  /**
   * Palette of the confirm button
   */
  type?: UiConfirmDialogType;

  role?: UiDialogRole;

  /**
   * Dialog title, referenced by `aria-labelledby`
   */
  title: string;
};
