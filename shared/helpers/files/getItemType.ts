import type { NOTE_ITEMS_TYPES } from "~~/shared/constants/spaces/values/notes/items/noteItems.js";

/**
 * Resolve a media presentation type, retaining a download fallback.
 *
 * @param mime - Validated MIME type
 *
 * @return File note item type
 */
export default function (
  mime: string,
): (typeof NOTE_ITEMS_TYPES)[keyof typeof NOTE_ITEMS_TYPES] {
  if (mime.startsWith("image/") && mime !== "image/svg+xml") {
    return "image";
  }
  if (mime.startsWith("video/")) {
    return "video";
  }
  if (mime.startsWith("audio/")) {
    return "audio";
  }
  return mime === "application/pdf" ? "pdf" : "file";
}
