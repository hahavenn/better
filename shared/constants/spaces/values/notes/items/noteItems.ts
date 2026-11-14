/**
 * Supported note item types.
 *
 * @description
 * Shared discriminants for persistence, validation and rendering. Keep the
 * values synchronized with NOTE_ITEMS_TUPLE.
 */
export const NOTE_ITEMS_TYPES = {
  /**
   * Plain text item without an attached original.
   */
  TEXT: "text",
  /**
   * Image attachment with an optional browser-generated preview.
   */
  IMAGE: "image",
  /**
   * Video attachment opened in the media viewer.
   */
  VIDEO: "video",
  /**
   * Audio attachment with inline playback controls.
   */
  AUDIO: "audio",
  /**
   * PDF attachment opened in a separate browser tab.
   */
  PDF: "pdf",
  /**
   * Generic file attachment offered as a download.
   */
  FILE: "file",
} as const;

/**
 * Note item types as an explicit readonly tuple.
 *
 * @description
 * Drizzle and Zod consume the literal tuple. Keep its values and order
 * synchronized with NOTE_ITEMS_TYPES when adding or removing a type.
 */
export const NOTE_ITEMS_TUPLE = [
  NOTE_ITEMS_TYPES.TEXT,
  NOTE_ITEMS_TYPES.IMAGE,
  NOTE_ITEMS_TYPES.VIDEO,
  NOTE_ITEMS_TYPES.AUDIO,
  NOTE_ITEMS_TYPES.PDF,
  NOTE_ITEMS_TYPES.FILE,
] as const;
