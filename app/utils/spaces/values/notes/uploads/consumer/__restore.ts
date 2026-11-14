import type { SafeFetchResult } from "~/types/fetch/safeFetch.js";
import type { UploadRecord } from "~/types/uploads.js";
import type { NoteFileUploadsResponse } from "~~/shared/apiResponses/spaces/values/notes/items/files.js";
import type createContext from "./__context.js";

import { NOTE_FILE_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/files.js";

import describe from "./__describe.js";

/**
 * Recover unfinished Notes attachments with their current destinations.
 *
 * @param context - Dependencies owned by this consumer instance
 * @return Generic records with Notes-owned targets, or a request failure
 */
export default async function (
  context: ReturnType<typeof createContext>,
): Promise<SafeFetchResult<UploadRecord[]>> {
  const response = await context.request<NoteFileUploadsResponse>(
    NOTE_FILE_ENDPOINTS.UPLOADS,
    undefined,
    {
      onError: "silent",
    },
  );
  if (!response.ok) {
    return response;
  }
  return {
    ok: true,
    data: response.data.map(describe),
  };
}
