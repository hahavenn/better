export type UiEditableFieldProps = {
  /**
   * Authoritative plain-text value used to initialize an edit session.
   */
  value: string | null;
  /**
   * Localized entity label for the editor and deletion confirmation.
   */
  entityLabel: string;
  /**
   * Offer deleting the entity when Backspace is pressed on an empty editor.
   *
   * @default false
   */
  offerDeleteOnEmpty?: boolean;
  /**
   * Confirm an empty-field deletion locally before emitting delete.
   *
   * @description
   * Disable when the parent owns deletion confirmation to avoid two dialogs.
   * Applies only with offerDeleteOnEmpty.
   * @default true
   */
  confirmDelete?: boolean;
  /**
   * Block editing and repeated saves while the parent's request is pending.
   */
  isLoading?: boolean | undefined;
};
