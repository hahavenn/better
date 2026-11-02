export type UiActionPromptAction = "primary" | "secondary";

export type UiActionPromptProps = {
  /** Accessible name of the non-modal prompt region. */
  label: string;

  /** Action whose asynchronous work is currently pending. */
  pendingAction?: UiActionPromptAction | null;

  /** Whether the primary action is unavailable. */
  primaryDisabled?: boolean;

  /** Whether the secondary action is unavailable. */
  secondaryDisabled?: boolean;
};
