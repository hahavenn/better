/**
 * Sources offered by the shared attachment picker.
 *
 * @description
 * Consumers own source acquisition, recording persistence and destinations.
 */
export type MediaCaptureKind = "audio" | "photo" | "video" | "screen";

/**
 * Capture states exposed by a consumer to recording controls.
 *
 * @description
 * Preview and sending belong to the result handoff; live controls render the
 * remaining states without depending on a feature's recording entity.
 */
export type MediaCaptureStatus =
  | "requesting"
  | "recording"
  | "paused"
  | "preparing"
  | "finalizing"
  | "preview"
  | "sending";
