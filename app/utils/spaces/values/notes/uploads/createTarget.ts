import type { UploadTarget } from "~/types/uploads.js";
import type { NoteFileUploadDestinationInput } from "~~/shared/types/spaces/values/notes/items/files.js";

import { NOTE_FILE_CONSUMER } from "~~/shared/constants/spaces/values/notes/items/files.js";

/**
 * Wrap a Notes destination for transport by the generic upload queue.
 *
 * @param destination - Stable note identity and current owning space
 * @return Consumer target grouping reservations for the same note
 */
export default function (
  destination: NoteFileUploadDestinationInput,
): UploadTarget {
  return {
    consumer: NOTE_FILE_CONSUMER,
    context: {
      noteId: destination.noteId,
      replacement: destination.replacement ?? null,
      spaceId: destination.spaceId,
    },
    key: destination.replacement
      ? `${destination.noteId}:${destination.replacement.itemId}`
      : destination.noteId,
  };
}
