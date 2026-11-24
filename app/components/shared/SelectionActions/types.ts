export type SelectionActionsDeleteAction = () => void;

export type SelectionActionsDeleteActionRegistration = (
  deleteAction: SelectionActionsDeleteAction,
) => () => void;

export type SelectionActionsProps = {
  /**
   * Feature-owned action for deleting the current selection
   *
   * @description When omitted, an active `SelectionActions` still owns the
   * Delete key but handles it as a no-op instead of falling through to a
   * surrounding entity action
   */
  deleteAction?: SelectionActionsDeleteAction;

  /** Stable feature-level action-log target for the Delete shortcut */
  deleteActionLog?: string;

  /**
   * Whether an action from the dropdown is in flight
   *
   * @description Blocks every user-driven close path and the reset button
   * until the operation finishes. The persistent active outline does not
   * depend on this state
   */
  isLoading?: boolean;

  /** Stable action-log target supplied by the owning feature */
  resetActionLog: string;

  /** Number of entities selected by the owning feature */
  selectedCount: number;

  /**
   * Use the shared thematic palette for the count/reset buttons and divider.
   *
   * @default true
   */
  useThematicPalette?: boolean;
};
