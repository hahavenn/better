/**
 * Syntax for a single HTTP byte range.
 *
 * @description
 * Capture optional start and end bounds. The endpoint validates their values
 * against the original size before streaming the selected range.
 */
export const RANGE_PATTERN = /^bytes=(\d*)-(\d*)$/;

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
