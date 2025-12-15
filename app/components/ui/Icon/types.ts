import type { StateTypes } from "~/types/state";

export type IconState = Extract<
  StateTypes,
  "default" | "hover" | "focus" | "disabled" | "active"
>;

export type IconProps = {
  /** State type of icon for styling */
  state: IconState;
};
