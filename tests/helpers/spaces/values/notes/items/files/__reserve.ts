import type { NoteFileUploadsResponse } from "~~/shared/apiResponses/spaces/values/notes/items/files.js";
import type { FileMetadata } from "~~/shared/types/files.js";
import type { NoteFileUpload } from "~~/shared/types/spaces/values/notes/items/files.js";

import { NOTE_FILE_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Reserve ordered originals for an owned note.
 *
 * @param Cookie - Authenticated owner
 * @param spaceId - Destination space
 * @param noteId - Destination note
 * @param files - Original descriptors
 * @param replacement - Optional existing item and expected original
 * @return Notes reservation records
 */
export default async function (
  Cookie: string,
  spaceId: string,
  noteId: string,
  files: FileMetadata[],
  replacement: NoteFileUpload["replacement"] = null,
) {
  const response = await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.UPLOADS, {
    method: "POST",
    headers: {
      Cookie,
    },
    body: JSON.stringify({
      files,
      spaceId,
      noteId,
      replacement,
    }),
  });
  if (response.status !== 201) {
    throw new Error(
      `Notes reservation ${response.status}: ${await response.text()}`,
    );
  }
  const result: NoteFileUploadsResponse = await response.json();
  return result;
}
