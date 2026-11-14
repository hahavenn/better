import type { UploadTarget } from "~/types/uploads.js";
import type { NoteFileUploadDestination } from "~~/shared/types/spaces/values/notes/items/files.js";

import { NOTE_FILE_CONSUMER } from "~~/shared/constants/spaces/values/notes/items/files.js";

import NoteFileUploadDestinationSchema from "~~/shared/schemas/spaces/values/notes/items/files/destination.js";

/**
 * Read a Notes-owned destination without accepting another consumer's data.
 *
 * @param target - Opaque destination carried by a shared upload task
 * @return Valid Notes destination, or null for unrelated or invalid context
 */
export default function (
  target: UploadTarget,
): NoteFileUploadDestination | null {
  if (target.consumer !== NOTE_FILE_CONSUMER) {
    return null;
  }
  const result = NoteFileUploadDestinationSchema.safeParse(target.context);
  return result.success ? result.data : null;
}
