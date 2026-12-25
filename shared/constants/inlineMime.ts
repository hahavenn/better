/**
 * MIME types permitted for inline original delivery.
 *
 * @description
 * Allow selected image formats, audio/video MIME families and PDF. The endpoint
 * uses this policy for both content disposition and the response MIME type.
 */
export const SAFE_INLINE_MIME =
  /^(?:image\/(?:jpeg|png|webp|gif|avif|bmp)|audio\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+|application\/pdf)$/;
