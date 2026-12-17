import type { SafeFetchResult } from "~/types/fetch/safeFetch.js";
import type { LoadingGradientType } from "~/types/loading/gradientTypes.js";
import type { FileUpload } from "~~/shared/types/files.js";

/**
 * Lifecycle stages displayed by the shared upload controls.
 */
export type UploadStatus =
  | "reserving"
  | "queued"
  | "preparing"
  | "uploading"
  | "paused"
  | "waiting"
  | "finalizing"
  | "complete"
  | "error"
  | "reselect"
  | "expired";

/**
 * Feature-owned destination carried without inspection by the upload queue.
 *
 * @description
 * The consumer selects an adapter; its opaque key groups ordered reservations.
 * Only that feature reads or constructs the destination context.
 */
export type UploadTarget = {
  consumer: string;
  context: unknown;
  key: string;
};

/**
 * Generic server upload metadata paired with its consumer-owned destination.
 */
export type UploadRecord = FileUpload & {
  target: UploadTarget;
};

/**
 * Session-local transport state for one upload, independent of its consumer.
 */
export type UploadTask = UploadRecord & {
  /**
   * Bytes accepted or currently reported by the active transfer.
   *
   * @description
   * Used for session-local progress; the server remains authoritative when
   * resuming a partial upload.
   */
  bytes: number;
  /**
   * Session-local progress colors shared by every view of this task.
   */
  gradientType: LoadingGradientType;
  /**
   * Whether the server has accepted this upload reservation.
   *
   * @description
   * False selections must reserve capacity before a transfer can start or
   * resume; paused selections retain their local source.
   */
  reserved: boolean;
  /**
   * Persistent reason shown beside this upload, or null without a failure.
   *
   * @description
   * Capacity failures keep the task paused and distinguish quota exhaustion,
   * filesystem inspection failure and database storage exhaustion. A later
   * manual resume can retry after the cause is resolved.
   */
  error:
    | "failed"
    | "mismatch"
    | "expired"
    | "unavailable"
    | "storage"
    | "storageQuota"
    | "databaseStorage"
    | "storageUnavailable"
    | "tooLarge"
    | null;
  /**
   * Current stage controlling queue scheduling and available actions.
   *
   * @description
   * Paused tasks retain their source and are not automatically retried.
   */
  status: UploadStatus;
};

/**
 * Publication result with the authoritative destination for later navigation.
 */
export type UploadFinished = {
  fileId: string;
  target: UploadTarget;
};

/**
 * Consumer capabilities used by the generic queue and transfer panel.
 *
 * @description
 * Factories create adapters in Pinia setup so dependencies belong to that app
 * instance. Request methods preserve the safe-fetch result contract. Optional
 * completion and navigation capabilities are explicitly null when unsupported.
 */
export type UploadConsumerAdapter = {
  /**
   * Reserve one ordered destination batch and normalize its upload records.
   *
   * @param tasks - Pending tasks sharing a consumer and destination key
   * @return Reserved records or a structured request failure
   */
  reserve: (tasks: UploadTask[]) => Promise<SafeFetchResult<UploadRecord[]>>;

  /**
   * Restore this consumer's unfinished uploads with their opaque targets.
   *
   * @return Recoverable records or a structured request failure
   */
  restore: () => Promise<SafeFetchResult<UploadRecord[]>>;

  /**
   * Verify publication and perform the feature's attachment transaction.
   *
   * @param task - Upload whose bytes have been accepted by tus
   * @param signal - Cancellation owned by the queue worker
   * @return Published file and destination, or a structured request failure
   */
  finish: (
    task: UploadTask,
    signal: AbortSignal,
  ) => Promise<SafeFetchResult<UploadFinished>>;

  /**
   * Refresh feature state after the queue accepts a current publication result.
   *
   * @param task - Completed task with its authoritative destination
   */
  onComplete: ((task: UploadTask) => Promise<void>) | null;

  /**
   * Navigate to and reveal a task's feature-owned destination.
   *
   * @param task - Task selected in the global transfer panel
   */
  open: ((task: UploadTask) => Promise<void>) | null;
};
