import type { UploadTask } from "~/types/uploads.js";
import type createContext from "./__context.js";

import readTarget from "~/utils/spaces/values/notes/uploads/readTarget.js";

/**
 * Refresh a completed attachment's space only while that space is active.
 *
 * @param context - Dependencies owned by this consumer instance
 * @param task - Completed task with the server's authoritative destination
 */
export default async function (
  context: ReturnType<typeof createContext>,
  task: UploadTask,
) {
  const destination = readTarget(task.target);
  if (destination && context.activeSpace.activeId === destination.spaceId) {
    await context.spaces.fetchFull(destination.spaceId, {
      onError: "silent",
    });
  }
}
