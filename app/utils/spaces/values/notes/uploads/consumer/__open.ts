import { navigateTo } from "#imports";

import type { UploadTask } from "~/types/uploads.js";
import type createContext from "./__context.js";

import PATHS from "~/constants/app/paths.js";

import readTarget from "~/utils/spaces/values/notes/uploads/readTarget.js";

/**
 * Navigate to a task's current space and request focus on its note.
 *
 * @param context - Dependencies owned by this consumer instance
 * @param task - Upload selected from the shared panel
 */
export default async function (
  context: ReturnType<typeof createContext>,
  task: UploadTask,
) {
  const destination = readTarget(task.target);
  if (!destination) {
    return;
  }
  context.noteUploads.destinationNoteId = destination.noteId;
  context.activeSpace.setActive(destination.spaceId);
  await navigateTo(context.localePath(PATHS.HOME));
}
