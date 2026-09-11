export type UiDialogRole = "dialog" | "alertdialog";

export type UiDialogProps = {
  /**
   * ARIA role of the dialog
   *
   * @description
   * `alertdialog` for dialogs that interrupt the user and require a response
   * (e.g. destructive action confirmation), `dialog` otherwise
   */
  role?: UiDialogRole;
};
