export type ContextMode = {
  /**
   * Unique identity of this activation, independent of the rendered panel.
   */
  owner: symbol;
  /**
   * Release the feature state when this context ends.
   */
  onClose: () => void;
  /**
   * Keep the context while an operation still owns its state.
   */
  canClose?: () => boolean;
  /**
   * Return true when Escape only cancels a nested interaction.
   */
  onEscape?: () => boolean;
};

export type ContextModeOptions = Omit<ContextMode, "owner">;
