import type {
  MediaCaptureKind,
  MediaCaptureStatus,
} from "~/types/media/capture.js";
import type { AudioDraftMetadata } from "~~/shared/types/spaces/values/notes/recordings.js";

export type RecordingKind = MediaCaptureKind;

export type RecordingStatus = MediaCaptureStatus;

/**
 * Stable recording issue keys used by UI state and localized notices.
 *
 * @description
 * Storage failure disables further checkpointing without stopping capture;
 * interruption retains the captured result on pause. Other keys describe
 * capture failures.
 */
export type RecordingIssue =
  | "denied"
  | "unavailable"
  | "unsupported"
  | "interrupted"
  | "storage"
  | "busy"
  | "failed";

/**
 * Reactive recording descriptor displayed inside its destination note.
 *
 * @description
 * Native streams, encoders, blobs and write promises belong to the store's
 * nonreactive runtime. This object describes UI and destination state only.
 */
export type NoteRecording = {
  /**
   * @description Local UUID retained across draft restoration and upload handoff.
   */
  id: string;

  /**
   * @description Source mode used for capture controls and result presentation.
   */
  kind: RecordingKind;
  /**
   * @description Display name; restored audio may include its saved WAV extension.
   */
  name: string;

  /**
   * @description Captured duration in seconds, excluding time spent paused.
   */
  duration: number;
  /**
   * @description Current issue key, or null when no recording issue is shown.
   */
  issue: RecordingIssue | null;
  /**
   * @description Latest microphone peak from 0 to 1; reset to zero on pause.
   */
  level: number;
  /**
   * @description Microphone preference for capture, not proof of a live device.
   */
  microphone: boolean;
  /**
   * @description Audio checkpointing has not failed; pending data may still flush.
   */
  persisted: boolean;
  /**
   * @description Whether the granted display stream actually contains audio.
   */
  sourceAudio: boolean;
  /**
   * @description Application lifecycle state, separate from MediaRecorder.state.
   */
  status: RecordingStatus;

  /**
   * @description Note that receives the attachment after successful upload.
   */
  noteId: string;
  /**
   * @description Current destination space, updated when its note is moved.
   */
  spaceId: string;
  /**
   * @description Stable upload task UUID after handoff; null before first send.
   */
  uploadId: string | null;

  /**
   * @description Creation time in the canonical ISO UTC millisecond format.
   */
  createdAt: string;
  /**
   * @description Latest descriptor change in the same ISO UTC format.
   */
  updatedAt: string;
};

/**
 * Retained audio content used for continuation and final WAVE construction.
 *
 * @description
 * Blocks share one mono PCM16 format across capture sessions, so restoration
 * does not require joining independently encoded media containers.
 */
export type AudioDraftSource = {
  /**
   * @description Latest in-memory checkpoint, possibly awaiting a disk write.
   */
  metadata: AudioDraftMetadata;
  /**
   * @description Ordered PCM blobs; successful writes replace them with disk files.
   */
  parts: Blob[];
};

/**
 * Release boundaries for one active microphone processing graph.
 *
 * @description
 * Normal pause flushes through stop; cancellation uses immediate dispose.
 */
export type AudioCapture = {
  /**
   * @description Request the final partial PCM block, then release devices.
   */
  stop: () => Promise<void>;
  /**
   * @description Release immediately without waiting for a final partial block.
   */
  dispose: () => void;
};

/**
 * Controls for one video encoder retained across source replacements.
 *
 * @description
 * Source tracks can end on pause while canvas and mixed output tracks retain
 * their identity, allowing the same encoded container to continue.
 */
export type VideoCapture = {
  /**
   * @description Pause encoding and release camera/display/microphone inputs.
   */
  pause: () => void;
  /**
   * @description Resume encoding after the caller installs newly granted inputs.
   */
  resume: () => Promise<void>;
  /**
   * @description Take ownership of new input streams and release previous ones.
   */
  replaceSource: (
    stream: MediaStream,
    microphone: MediaStream | null,
  ) => Promise<void>;
  /**
   * @description Finalize the media container, return its blob and release resources.
   */
  stop: () => Promise<Blob>;
  /**
   * @description Release immediately and discard retained encoded chunks.
   */
  dispose: () => void;
};
