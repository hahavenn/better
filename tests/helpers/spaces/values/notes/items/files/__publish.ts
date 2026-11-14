import type { NoteFileUploadFinishedResponse } from "~~/shared/apiResponses/spaces/values/notes/items/files.js";
import type { FileMetadata } from "~~/shared/types/files.js";
import type { NoteFileUpload } from "~~/shared/types/spaces/values/notes/items/files.js";

import { NOTE_FILE_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import FilesHelper from "~~/tests/helpers/files/index.js";

import reserve from "./__reserve.js";

/**
 * Attach a verified original when another feature is the test subject.
 *
 * @param Cookie - Authenticated owner
 * @param spaceId - Destination space
 * @param noteId - Destination note
 * @param bytes - Original content
 * @param overrides - Display metadata
 * @param replacement - Existing item and expected original, or null
 * @return Original metadata and authoritative attachment result
 */
export default async function (
  Cookie: string,
  spaceId: string,
  noteId: string,
  bytes: Uint8Array,
  overrides: Partial<FileMetadata> = {},
  replacement: NoteFileUpload["replacement"] = null,
) {
  const file = FilesHelper.createBaseData({
    ...overrides,
    size: bytes.length,
  });
  await reserve(
    Cookie,
    spaceId,
    noteId,
    [
      file,
    ],
    replacement,
  );
  await FilesHelper.bind(Cookie, file.id, bytes);
  if (bytes.length > 0) {
    await FilesHelper.send(Cookie, file.id, bytes);
  }
  const response = await ApiHelper.fetch(NOTE_FILE_ENDPOINTS.FINISH(file.id), {
    method: "POST",
    headers: {
      Cookie,
    },
  });
  if (!response.ok) {
    throw new Error(
      `Notes publication ${response.status}: ${await response.text()}`,
    );
  }
  const result: NoteFileUploadFinishedResponse = await response.json();
  return {
    file,
    ...result,
  };
}
