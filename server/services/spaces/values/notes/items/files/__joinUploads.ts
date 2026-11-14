import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteFileUpload } from "~~/server/types/spaces/values/notes/items/files.js";
import type { FileUpload } from "~~/shared/types/files.js";
import type { NoteFileUpload } from "~~/shared/types/spaces/values/notes/items/files.js";

/**
 * Join generic upload records to their Notes-owned bindings.
 *
 * @description
 * Binding creation time preserves selection order. The later update timestamp
 * keeps the combined entity consistent after transfer or destination changes.
 *
 * @param uploads - Public generic uploads
 * @param bindings - Owned binding records with current space IDs
 *
 * @return Notes-specific recovery records
 */
export default function (
  uploads: FileUpload[],
  bindings: {
    binding: DbNoteFileUpload;
    spaceId: DbNote["spaceId"];
  }[],
): NoteFileUpload[] {
  const byId = new Map(
    uploads.map((upload) => [
      upload.id,
      upload,
    ]),
  );
  return bindings.flatMap(({ binding, spaceId }) => {
    const upload = byId.get(binding.uploadId);
    return upload
      ? [
          {
            ...upload,
            itemId: binding.itemId,
            noteId: binding.noteId,
            replacement:
              binding.replaceItemId && binding.expectedFileId
                ? {
                    itemId: binding.replaceItemId,
                    fileId: binding.expectedFileId,
                  }
                : null,
            spaceId,
            createdAt: binding.createdAt,
            updatedAt: new Date(
              Math.max(
                Date.parse(upload.updatedAt),
                Date.parse(binding.updatedAt),
              ),
            ).toISOString(),
          },
        ]
      : [];
  });
}
