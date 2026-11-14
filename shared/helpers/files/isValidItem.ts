import type { FileMetadata } from "~~/shared/types/files.js";

import NoteItemContentSchema from "~~/shared/schemas/spaces/values/notes/items/__content.js";

/**
 * Check a note item's content discriminator and file association.
 *
 * @param item - Parsed item content, with creation defaults allowed
 *
 * @return Whether the type-specific content schema accepts the item
 */
export default function (item: {
  type: string;
  file?: FileMetadata | null | undefined;
  fileId?: string | null | undefined;
}) {
  return NoteItemContentSchema.safeParse({
    type: item.type,
    file: item.file ?? null,
    fileId: item.fileId ?? null,
  }).success;
}
