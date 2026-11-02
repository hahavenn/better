export type UiTutorialPlacement = "bottom" | "left" | "right" | "top";
export type UiTutorialNextAction =
  | "activate"
  | "activate-and-wait"
  | "close"
  | "none";

export type UiTutorialStep = {
  /** Stable technical step identifier. */
  id: string;

  /** Visible step heading. */
  title: string;

  /** Visible step explanation. */
  description: string;

  /** Value of the target's `data-tutorial-target` attribute. */
  target: string;

  /** Preferred tooltip side. */
  placement?: UiTutorialPlacement;

  /** Continue without an error when the target does not exist. */
  optional?: boolean;

  /** Move after a click; expanded controls must be open after the click. */
  advanceOnTargetClick?: boolean;

  /** Close when external focus loss hides the target after rendering. */
  closeOnTargetBlur?: boolean;

  /** Action applied to a visible target before Next advances. */
  nextAction?: UiTutorialNextAction;
};

export type UiTutorialError = {
  stepId: UiTutorialStep["id"];
  target: UiTutorialStep["target"];
};

export type UiTutorialProps = {
  steps: readonly UiTutorialStep[];

  /** Maximum wait for an asynchronously rendered required target. */
  targetTimeout?: number;
};
