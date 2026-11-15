export type UiDropdownProps = {
  /**
   * Should the dropdown be closed on click outside of the trigger and dropdown
   */
  outsideClose?: boolean;

  /**
   * Which edge or center of the trigger the dropdown is aligned to
   */
  align?: "left" | "center" | "right";

  /**
   * Preferred vertical side, with a viewport-aware fallback
   */
  side?: "top" | "bottom";

  /**
   * Whether the open panel shows a blocking loading outline
   */
  isLoading?: boolean;

  /**
   * Whether the panel width should match the trigger root width
   *
   * @description
   * The panel still shrinks when needed to preserve its viewport gap
   */
  matchTriggerWidth?: boolean;
};
