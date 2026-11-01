export type SelectionActionsProps = {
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
};
