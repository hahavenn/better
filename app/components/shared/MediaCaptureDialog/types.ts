import type {
  MediaCaptureKind,
  MediaCaptureStatus,
} from "~/types/media/capture.js";

/**
 * Consumer-owned inputs for the shared live capture screen.
 *
 * @description
 * The component borrows its stream and emits intent; it never acquires or
 * stops devices, encodes media or accesses a feature store.
 */
export type MediaCaptureDialogProps = {
  /**
   * @description Optional semantic targets supplied by the consuming feature.
   */
  actionLogs?: Partial<
    Record<
      "close" | "takePhoto" | "record" | "pause" | "resume" | "finish",
      string
    >
  >;
  /**
   * @description Elapsed captured time in seconds; never displayed for photos.
   */
  duration: number;
  /**
   * @description Localized issue text, or null when capture has no issue.
   */
  issue: string | null;
  /**
   * @description Visual source mode; audio-only capture uses separate controls.
   */
  kind: Exclude<MediaCaptureKind, "audio">;
  /**
   * @description Whether the next recording segment includes microphone audio.
   */
  microphone: boolean;
  /**
   * @description Whether the display source actually supplied an audio track.
   */
  sourceAudio: boolean;
  /**
   * @description Consumer state controlling available live capture actions.
   */
  status: MediaCaptureStatus;
  /**
   * @description Borrowed live preview stream; its lifetime belongs to the caller.
   */
  stream: MediaStream | null;
  /**
   * @description Visible and accessible dialog title supplied by the caller.
   */
  title: string;
};
