type ProgressBarAria = {
  /** Id of the element that labels the progress bar. */
  labelledBy?: string;

  /** Human-readable description of the current progress. */
  valueText?: string;
};

export type ProgressBarProps = {
  /** Accessible naming and value description. */
  aria?: ProgressBarAria;

  /** Number of completed items. */
  completed: number;

  /**
   * Whether reaching valid 100% progress launches a local confetti burst
   *
   * @default false
   */
  confetti?: boolean;

  /** Total number of items. */
  total: number;
};
