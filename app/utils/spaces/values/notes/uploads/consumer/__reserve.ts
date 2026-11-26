import type { SafeFetchResult } from "~/types/fetch/safeFetch.js";
import type { UploadRecord, UploadTask } from "~/types/uploads.js";
import type { NoteFileUploadsResponse } from "~~/shared/apiResponses/spaces/values/notes/items/files.js";
import type createContext from "./__context.js";

import { NOTE_FILE_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/files.js";

import readTarget from "~/utils/spaces/values/notes/uploads/readTarget.js";

import describe from "./__describe.js";

/**
 * Reserve one note's ordered selection through the Notes attachment endpoint.
 *
 * @param context - Dependencies owned by this consumer instance
 * @param tasks - Queued originals sharing one destination
 * @return Normalized reservation records or a structured request failure
 */
export default async function (
  context: ReturnType<typeof createContext>,
  tasks: UploadTask[],
): Promise<SafeFetchResult<UploadRecord[]>> {
  const target = tasks[0]?.target;
  const destination = target ? readTarget(target) : null;
  if (!destination) {
    return {
      ok: false,
      error: {
        cancelled: false,
        code: 404,
        message: null,
      },
    };
  }
  const response = await context.request<NoteFileUploadsResponse>(
    NOTE_FILE_ENDPOINTS.UPLOADS,
    {
      method: "POST",
      body: {
        ...destination,
        files: tasks.map(({ id, name, size, mime }) => ({
          id,
          name,
          size,
          mime,
        })),
      },
    },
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
