/**
 * Inputs for a destination-independent attachment menu.
 *
 * @description
 * File selection and capture preferences are local UI state. The caller
 * supplies action semantics and owns recording, upload and persistence.
 */
export type AttachmentMenuProps = {
  /**
   * @description Optional stable action-log targets for individual menu actions.
   */
  actionLogs?: Partial<
    Record<
      | "open"
      | "audio"
      | "photo"
      | "video"
      | "screen"
      | "choosePhoto"
      | "chooseVideo"
      | "chooseFile"
      | "screenStart",
      string
    >
  >;
  /**
   * @description Prevent opening the picker and accepting capture actions.
   */
  disabled?: boolean;
  /**
   * @description Optional tutorial marker owned by the consuming feature.
   */
  tutorialTarget?: string;
};
