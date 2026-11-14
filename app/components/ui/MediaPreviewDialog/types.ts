/**
 * Media formats supported by the full-size viewer.
 */
export type UiMediaPreviewType = "image" | "video";

export type UiMediaPreviewDialogProps = {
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
