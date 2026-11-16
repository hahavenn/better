export type UiSidebarLayoutProps = {
  /**
   * Show the container loading outline and block its content.
   */
  isLoading?: boolean;

  /**
   * Block user-driven dropdown changes while navigation is pending.
   *
   * @description
   * The consumer must also apply this state to its trigger control.
   */
  isNavigationLoading?: boolean;
};
