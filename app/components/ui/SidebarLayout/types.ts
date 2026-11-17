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

export type UiSidebarLayoutNavigationSlotProps = {
  /**
   * Dismiss the mobile dropdown after accepting an action.
   */
  close: () => void;

  /**
   * Static location where this navigation slot instance is rendered.
   *
   * @description
   * Independent of viewport size and identical during SSR and hydration.
   * Use it for controls that belong only to one navigation location.
   */
  placement: "sidebar" | "dropdown";
};
