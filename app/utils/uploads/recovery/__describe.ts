import type { UploadTask } from "~/types/uploads.js";
import type { UploadRecoveryMetadata } from "~/types/uploadsRecovery.js";

/**
 * Keep durable upload identity and pause intent without presentation state.
 *
 * @param task - Current generic queue snapshot
 * @param position - Stable local ordering within a selection batch
 * @return Metadata to commit after its original has been copied
 */
export default function (
  task: UploadTask,
  position: number,
): UploadRecoveryMetadata {
  return {
    version: 1,
    position,
    record: {
      id: task.id,
      mime: task.mime,
      name: task.name,
      size: task.size,
      fingerprint: task.fingerprint,
      offset: task.offset,
      fileId: task.fileId,
      target: task.target,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    },
    paused: task.status === "paused",
    reserved: task.reserved,
    savedAt: new Date().toISOString(),
  };
}
