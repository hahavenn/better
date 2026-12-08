export type UiDialogRole = "dialog" | "alertdialog";

/**
 * Choose a fullscreen surface for all widths or selected responsive ranges.
 *
 * @description
 * False keeps the ordinary panel. True always fills the viewport. Mobile
 * applies below 48rem; mobile-tablet applies below the 80rem desktop boundary.
 */
export type UiDialogFullscreen = boolean | "mobile" | "mobile-tablet";

/**
 * Arrange dialog actions without per-consumer alignment styles.
 *
 * @description
 * Rows wrap at the viewport boundary; columns stack at the right edge.
 * Mobile footers use full-width columns with the primary action first when
 * visible viewport height is at least 32rem; shorter viewports use rows.
 */
export type UiDialogActionsDirection = "row" | "column";

/**
 * Configure the shared action layout used by modal footers.
 *
 * @description Buttons retain ownership of their labels, fill and behavior.
 */
export type UiDialogActionsProps = {
  /**
   * @description Layout at widths of 48rem and above; defaults to a
   * right-aligned row. Mobile uses full-width columns, falling back to a row
   * when visible viewport height is below 32rem.
   */
  direction?: UiDialogActionsDirection;
};

/**
 * Separate primary acceptance from the remaining footer actions.
 *
 * @description Keyed groups preserve their controls when responsive order changes.
 */
export type UiDialogActionsSlots = {
  /**
   * @description Secondary actions in their intended reading order.
   */
  default?: () => unknown;

  /**
   * @description Main action, first in columns and last in rows.
   */
  primary?: () => unknown;
};

/**
 * Configure the shared dialog dismissal control.
 *
 * @description The dialog owner decides whether closing is currently allowed.
 */
export type UiDialogCloseButtonProps = {
  /**
   * Consumer-owned semantic target forwarded to the concrete close button.
   *
   * @description Omit when the owning feature does not log this action.
   */
  actionLog?: string | undefined;

  /**
   * Block the close button while the owner completes a pending operation.
   *
   * @default false
   */
  disabled?: boolean | undefined;
};

export type UiDialogProps = {
  /**
   * Consumer-owned semantic target for the built-in close button.
   *
   * @description Other dismissal paths retain their existing logging behavior.
   */
  closeActionLog?: string | undefined;

  /**
   * @description Responsive fullscreen policy; defaults to false.
   */
  fullscreen?: UiDialogFullscreen;

  /**
   * @description Layout of footer slots at widths of 48rem and above; defaults
   * to row. Mobile stacks full-width actions with primary first when vertical
   * space permits; below 32rem of visible height it uses a row.
   */
  actionsDirection?: UiDialogActionsDirection;

  /**
   * Maximum panel width within the dialog's viewport-relative width.
   */
  maxWidth?: string;

  /**
   * Allow the central content to scroll when it exceeds the available space.
   *
   * @description
   * Defaults to true. Set false when slot content constrains its own layout
   * and owns an inner scroll region, keeping its controls outside that region.
   */
  scrollable?: boolean;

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
   * Blocks closing the dialog (close button, `Esc`, overlay click) so the pending operation
   * stays on screen, and exposes the state to assistive techs via `aria-busy`
   */
  isLoading?: boolean | undefined;
};

/**
 * Link a dialog's body content to the modal's accessible name and description.
 *
 * @description The dialog creates these unique ids for each instance.
 */
export type UiDialogContentScope = {
  /**
   * @description Assign to the description when the body renders one.
   */
  descriptionId: string;

  /**
   * @description Assign to the heading used as the dialog's accessible name.
   */
  titleId: string;
};

/**
 * Expose accessible content and consistently aligned actions to dialog owners.
 *
 * @description
 * Actions are wrapped automatically and stay outside a caller-owned body
 * scroll region. Existing default-slot-only dialogs remain supported.
 */
export type UiDialogSlots = {
  /**
   * @description Fixed heading outside the scrolling content. Receives the
   * same title and description ids as the default slot. The dialog supplies
   * the close button automatically alongside this heading content.
   */
  header?: (scope: UiDialogContentScope) => unknown;

  /**
   * @description Body content with ids for its title and description.
   */
  default?: (scope: UiDialogContentScope) => unknown;

  /**
   * @description Secondary action buttons in reading and keyboard order.
   */
  actions?: () => unknown;

  /**
   * @description Main footer action, first in columns and last in rows.
   */
  "primary-action"?: () => unknown;
};
