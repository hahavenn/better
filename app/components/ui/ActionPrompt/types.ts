export type UiActionPromptAction = "primary" | "secondary";

export type UiActionPromptProps = {
  /**
   * Render in the surrounding layout so a dialog can own keyboard focus.
   *
   * @default false
   */
  inline?: boolean;

  /** Accessible name of the non-modal prompt region. */
  label: string;

  /** Action whose asynchronous work is currently pending. */
  pendingAction?: UiActionPromptAction | null;

  /** Whether the primary action is unavailable. */
  primaryDisabled?: boolean;

  /** Whether the secondary action is unavailable. */
  secondaryDisabled?: boolean;
};
