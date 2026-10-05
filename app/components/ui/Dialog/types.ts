export type UiDialogRole = "dialog" | "alertdialog";

export type UiDialogProps = {
  /**
   * Whether the dialog content renders an element with the provided
   * description id
   */
  hasDescription?: boolean;

  /**
   * ARIA role of the dialog
   *
   * @description
   * `alertdialog` for dialogs that interrupt the user and require a response
   * (e.g. destructive action confirmation), `dialog` otherwise
   */
  role?: UiDialogRole;

  /**
   * Loading state of the operation the dialog was opened for
   *
   * @description
   * Blocks closing the dialog (`Esc`, overlay click) so the pending operation
   * stays on screen, and exposes the state to assistive techs via `aria-busy`
   */
  isLoading?: boolean | undefined;
};
