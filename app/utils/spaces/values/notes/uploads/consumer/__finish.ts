import type { SafeFetchResult } from "~/types/fetch/safeFetch.js";
import type { UploadFinished, UploadTask } from "~/types/uploads.js";
import type { NoteFileUploadFinishedResponse } from "~~/shared/apiResponses/spaces/values/notes/items/files.js";
import type createContext from "./__context.js";

import { NOTE_FILE_ENDPOINTS } from "~~/shared/constants/spaces/values/notes/items/files.js";

import createTarget from "~/utils/spaces/values/notes/uploads/createTarget.js";
import readTarget from "~/utils/spaces/values/notes/uploads/readTarget.js";

/**
 * Publish a Notes item and retain the server's current destination.
 *
 * @param context - Dependencies owned by this consumer instance
 * @param task - Upload whose original bytes have finished transferring
 * @param signal - Cancellation owned by the generic worker
 * @return Published file id and updated target, or a request failure
 */
export default async function (
  context: ReturnType<typeof createContext>,
  task: UploadTask,
  signal: AbortSignal,
): Promise<SafeFetchResult<UploadFinished>> {
  const response = await context.request<NoteFileUploadFinishedResponse>(
    NOTE_FILE_ENDPOINTS.FINISH(task.id),
    {
      method: "POST",
      signal,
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
    data: {
      fileId: task.id,
      target: createTarget({
        ...response.data,
        replacement: readTarget(task.target)?.replacement ?? null,
      }),
    },
  };
}
