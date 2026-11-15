export type UiMediaPreviewProps = {
  /**
   * @description Accessible name of the preview button.
   */
  label: string;

  /**
   * @description Prepared thumbnail URL, or null for the photo placeholder.
   */
  src: string | null;

  /**
   * @description Prevent activation while the consumer handles a request.
   */
  disabled?: boolean;

  /**
   * @description Show preparation text without preventing activation.
   */
  isLoading?: boolean;
};
