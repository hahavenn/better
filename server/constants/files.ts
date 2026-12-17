/**
 * Syntax for a single HTTP byte range.
 *
 * @description
 * Capture optional start and end bounds. The endpoint validates their values
 * against the original size before streaming the selected range.
 */
export const RANGE_PATTERN = /^bytes=(\d*)-(\d*)$/;

/**
 * MIME types permitted for inline original delivery.
 *
 * @description
 * Allow selected image formats, audio/video MIME families and PDF. The endpoint
 * uses this policy for both content disposition and the response MIME type.
 */
export const SAFE_INLINE_MIME =
  /^(?:image\/(?:jpeg|png|webp|gif|avif|bmp)|audio\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+|application\/pdf)$/;

/**
 * Filename characters requiring escaping after encodeURIComponent.
 *
 * @description
 * Match the remaining characters escaped by the original response when
 * constructing its encoded Content-Disposition filename.
 */
export const ENCODED_FILENAME_CHARACTERS = /[!'()*]/g;

/**
 * Bounded tus metadata capacity promised with each unfinished original.
 */
export const UPLOAD_METADATA_RESERVE_BYTES = 16_384;
