import type { UiColorPickerValue } from "~/components/ui/ColorPicker/types.js";
import type {
  ImageEditorHistory,
  ImageEditorResult,
  ImageEditorSize,
} from "~/types/media/imageEditor.js";

export type UiImageEditorProps = {
  source: Blob;
  name: string;
  history?: ImageEditorHistory | undefined;
  onAction?: ((action: string) => void) | undefined;
};

/**
 * Configure the transient text frame within an image editor's canvas stage.
 *
 * @description The parent owns image history; this child owns only pending input.
 */
export type UiImageEditorTextProps = {
  /**
   * @description Current image dimensions in native pixels.
   */
  size: ImageEditorSize;

  /**
   * @description CSS pixels per native image pixel at the current zoom.
   */
  scale: number;

  /**
   * @description Selected text color and opacity percentage.
   */
  color: UiColorPickerValue;

  /**
   * @description Full-frame fill, or null when background is disabled.
   */
  background: UiColorPickerValue | null;

  /**
   * @description Prevent editing during source preparation or export.
   */
  disabled: boolean;
};

/**
 * Complete physical input before the session changes its semantic state.
 *
 * @description These methods remain available while the workspace DOM remounts.
 */
export type UiImageEditorInteraction = {
  /**
   * @description Finish the current input without confirming the active tool.
   */
  finishInteraction: () => boolean;

  /**
   * @description Finish native text editing before accepting its frame.
   */
  finishEditing: () => void;

  /**
   * @description Clear the physical stroke state after commit or cancellation.
   */
  cancelDraft: () => void;

  /**
   * @description End a pending crop drag when discarding tool changes.
   */
  clearCropGesture: () => void;

  /**
   * @description Keep the keyboard cursor inside the current image dimensions.
   */
  clampCursor: () => void;
};

/**
 * Identify editor-owned failure messages independently of a mounted control.
 *
 * @description The session's SFC owner supplies the localized message.
 */
export type UiImageEditorError =
  | "load_failed"
  | "preview_failed"
  | "export_failed"
  | "history_limit"
  | "rotation_small";

/**
 * Connect one editor session to its host dialog and physical input owner.
 *
 * @description All callbacks and source resources belong to this editor opening.
 */
export type UiImageEditorSessionOptions = {
  /**
   * @description Translate an editor failure using the owning SFC's catalog.
   */
  translate: (key: UiImageEditorError) => string;

  /**
   * @description Deliver the edited file and its reusable working history.
   */
  apply: (result: ImageEditorResult) => void;

  /**
   * @description Close this editor opening without applying another result.
   */
  cancel: () => void;

  /**
   * @description Resolve the input owner after both controllers are constructed.
   */
  interaction: () => UiImageEditorInteraction | null;
};
