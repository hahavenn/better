export type ContextBarProps = {
  /**
   * Accessible name and tooltip for the close button.
   */
  closeLabel: string;
  /**
   * Stable feature-owned target forwarded to the concrete close button.
   */
  closeActionLog: string;
  /**
   * Block closing while the owning feature is busy.
   */
  isLoading?: boolean;
  /**
   * Use the application's effective palette for the divider and button.
   */
  useThematicPalette?: boolean;
};
