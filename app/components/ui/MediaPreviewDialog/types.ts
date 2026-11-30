/**
 * Media formats supported by the full-size viewer.
 */
export type UiMediaPreviewType = "image" | "video";

export type UiMediaPreviewDialogProps = {
  /**
   * Let the consumer decide whether a user close request discards its source.
   *
   * @description
   * When true, the close button, Escape and backdrop emit requestClose
   * instead of changing the model. The consumer can confirm deletion first.
   * Defaults to false, preserving immediate close for ordinary viewers.
   */
  interceptClose?: boolean;

  /**
   * Hide the viewer and suspend its focus trap while a confirmation is open.
   *
   * @description
   * Keep the mounted media and source URL while hiding the overlay and
   * stopping playback. Returning to false refits and focuses the viewer.
   * Defaults to false; used with intercepted close confirmation dialogs.
   */
  suspended?: boolean;

  /**
   * Original media URL supplied by the consumer.
   */
  src: string;

  /**
   * Accessible media name and visible dialog heading.
   */
  title: string;

  /**
   * Browser element used to display the original.
   */
  type: UiMediaPreviewType;
};
