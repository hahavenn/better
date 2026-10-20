export type UiDropdownProps = {
  /**
   * Should the dropdown be closed on click outside of the trigger and dropdown
   */
  outsideClose?: boolean;

  /**
   * Which side of the trigger the dropdown is aligned to
   */
  align?: "left" | "right";

  /**
   * Whether the open panel shows a blocking loading outline
   */
  isLoading?: boolean;
};
