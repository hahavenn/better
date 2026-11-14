import type { LoadingGradientType } from "~/types/loading/gradientTypes.js";

type ProgressBarAria = {
  /**
   * Accessible label when no visible labeling element is connected.
   */
  label?: string;

  /**
   * Id of the element that labels the progress bar.
   */
  labelledBy?: string;

  /**
   * Human-readable description of the current progress.
   */
  valueText?: string;
};

export type ProgressBarProps = {
  /**
   * Whether the gradient moves while motion preferences allow it.
   *
   * @default false
   */
  animated?: boolean;

  /**
   * Accessible naming and value description.
   */
  aria?: ProgressBarAria;

  /**
   * Completed units, such as items or bytes.
   */
  completed: number;

  /**
   * Whether reaching valid 100% progress launches a local confetti burst
   *
   * @default false
   */
  confetti?: boolean;

  /**
   * Optional gradient color pair; omitted bars use the success color.
   *
   * @description
   * Numeric variants select the colorful loading palettes. The explicit
   * neutral variant shares the gray colors of suspended upload outlines.
   */
  gradient?: LoadingGradientType | "neutral";

  /**
   * Whether each unit is separated by a divider.
   *
   * @default true
   */
  segmented?: boolean;

  /**
   * Total units, in the same measure as completed.
   */
  total: number;
};
