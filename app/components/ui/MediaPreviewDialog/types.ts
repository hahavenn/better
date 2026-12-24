import type { UiDialogFullscreen } from "~/components/ui/Dialog/types.js";
import type { ImageEditorHistory } from "~/types/media/imageEditor.js";

/**
 * Restrict carousel rendering to media supported by the viewer.
 *
 * @description Other file types stay in the consumer's ordinary upload flow.
 */
export type UiMediaPreviewType = "image" | "video";

/**
 * Describe one consumer-owned attachment in the carousel.
 *
 * @description
 * Items preserve attachment identity and order while local edits replace only
 * their preview. Source URLs and original bytes remain owned by the consumer.
 */
export type UiMediaPreviewItem = {
  /**
   * @description Stable identity used to associate drafts and save results.
   */
  id: string;

  /**
   * @description Original display URL, including protected or object URLs.
   */
  src: string;

  /**
   * @description Accessible media title and fallback editor filename.
   */
  title: string;

  /**
   * @description Select image display or video playback.
   */
  type: UiMediaPreviewType;

  /**
   * @description Original local bytes; null when only a remote URL is available.
   */
  file: Blob | null;

  /**
   * @description Override the dialog's editing permission for this item.
   */
  editable?: boolean;

  /**
   * @description Override replacement permission; replacement is image-only.
   */
  replaceable?: boolean;
};

/**
 * Hand each attachment's accepted bytes back to the saving consumer.
 *
 * @description
 * Results include unchanged items in carousel order so the consumer can retain
 * attachment positions and decide which files need uploading or replacement.
 */
export type UiMediaPreviewOutput = {
  /**
   * @description Identity of the corresponding input item.
   */
  id: string;

  /**
   * @description Latest applied bytes, original local bytes, or null for an
   * unchanged remote attachment whose bytes were not supplied.
   */
  file: Blob | null;

  /**
   * @description Whether a local edit or replacement needs saving.
   */
  changed: boolean;
};

/**
 * Retain one image's reversible edit session inside the viewer.
 *
 * @description
 * The viewer releases drafts and their object URLs on session close or source
 * reset. Editing always starts from source rather than the flattened preview.
 */
export type UiMediaPreviewDraft = {
  /**
   * @description Original bytes for this history, updated on replacement.
   */
  source: Blob;

  /**
   * @description Whether source replaces the input item; restoring its pixels
   * must still leave a pending attachment replacement.
   */
  replaced: boolean;

  /**
   * @description Pending output; null when the input attachment is unchanged.
   */
  file: File | null;

  /**
   * @description Undo/redo state, undefined before the first applied edit.
   */
  history: ImageEditorHistory | undefined;

  /**
   * @description Viewer-owned object URL for the output, null without one.
   */
  url: string | null;
};

/**
 * Configure standalone media viewing or a consumer-supplied carousel.
 *
 * @description
 * A nonempty items array takes precedence over src/title/type/file. Applying an
 * edit updates local drafts; final persistence remains the consumer's job.
 */
export type UiMediaPreviewDialogProps = {
  /**
   * @description Responsive fullscreen policy; defaults to mobile-tablet.
   */
  fullscreen?: UiDialogFullscreen;

  /**
   * @description Emit requestClose instead of closing, letting the consumer
   * confirm disposal of captured media. Defaults to false.
   */
  interceptClose?: boolean;

  /**
   * @description Hide the viewer and suspend playback and focus while another
   * modal owns them. Defaults to false.
   */
  suspended?: boolean;

  /**
   * @description Standalone media URL; defaults to an empty string.
   */
  src?: string;

  /**
   * @description Standalone accessible title; defaults to an empty string.
   */
  title?: string;

  /**
   * @description Standalone media renderer; defaults to image.
   */
  type?: UiMediaPreviewType;

  /**
   * @description Ordered media supplied by the consumer; omit or pass an empty
   * array to use the standalone media props.
   */
  items?: UiMediaPreviewItem[];

  /**
   * @description Zero-based starting slide on each opening; defaults to zero.
   */
  initialIndex?: number;

  /**
   * @description Default editing permission for images; defaults to false.
   */
  editable?: boolean;

  /**
   * @description Default replacement permission for images; defaults to false.
   */
  replaceable?: boolean;

  /**
   * @description Optional standalone bytes for editing or saving. Explicit
   * undefined is accepted when a caller forwards an unavailable capture.
   */
  file?: Blob | undefined;

  /**
   * @description Load missing image bytes through the consumer's authenticated
   * request boundary. Honor the signal; return null when bytes are unavailable.
   */
  loadImage?: (
    item: UiMediaPreviewItem,
    signal: AbortSignal,
  ) => Promise<Blob | null>;

  /**
   * @description Show the explicit save button with this label when nonempty.
   */
  saveLabel?: string;

  /**
   * @description Allow saving without pending edits, for reviewing new uploads.
   * Defaults to false.
   */
  saveUnchanged?: boolean;

  /**
   * @description Consumer-owned saving state that blocks conflicting actions
   * and displays the save button's loading indicator. Defaults to false.
   */
  isSaving?: boolean;

  /**
   * @description Receive viewer and editor action suffixes so the feature can
   * log stable semantic actions under its own entity name.
   */
  onAction?: (action: string) => void;
};

/**
 * Expose close requests and accepted results without owning persistence.
 *
 * @description The open state is controlled separately by the boolean model.
 */
export type UiMediaPreviewDialogEmits = {
  /**
   * @description Report cancellation by Escape, backdrop or discarding unsaved edits.
   */
  cancel: [];

  /**
   * @description Ask the consumer to close when interceptClose is enabled.
   */
  requestClose: [];

  /**
   * @description Submit the full ordered result list without closing the viewer.
   */
  save: [
    outputs: UiMediaPreviewOutput[],
  ];
};

/**
 * Let consumer footer actions use the currently accepted preview result.
 *
 * @description
 * Local edits may change src and file while item retains its input identity.
 */
export type UiMediaPreviewFooterScope = {
  /**
   * @description Close the mobile action menu before running a custom action.
   * Does not close the preview or change its drafts.
   */
  closeActions: () => void;

  /**
   * @description Whether these controls render inside the mobile More menu.
   * Use borderless buttons with left-aligned content when true.
   */
  inMenu: boolean;

  /**
   * @description Active consumer-supplied item, before local draft changes.
   */
  item: UiMediaPreviewItem;

  /**
   * @description Current display URL, including an applied edit or replacement.
   */
  src: string;

  /**
   * @description Active output bytes, or null for an unchanged remote item.
   */
  file: Blob | null;

  /**
   * @description Accepted results for all items in their input order.
   */
  outputs: UiMediaPreviewOutput[];

  /**
   * @description Whether any item in the carousel has a pending change.
   */
  changed: boolean;
};

/**
 * Type the viewer's consumer-owned footer content.
 *
 * @description Keeps custom send, copy and download controls outside the UI.
 */
export type UiMediaPreviewDialogSlots = {
  /**
   * @description Secondary actions, grouped into More on mobile. Call
   * closeActions when accepting a custom action to dismiss that menu.
   */
  footer?: (scope: UiMediaPreviewFooterScope) => unknown;

  /**
   * @description Messages below the actions, always outside the mobile menu.
   */
  "footer-status"?: (scope: UiMediaPreviewFooterScope) => unknown;

  /**
   * Replace the built-in save button with a consumer-owned primary action.
   *
   * @description Uses the same draft scope as footer. Appears first in columns
   * and last in rows, including mobile rows on short viewports.
   */
  "primary-footer"?: (scope: UiMediaPreviewFooterScope) => unknown;
};
