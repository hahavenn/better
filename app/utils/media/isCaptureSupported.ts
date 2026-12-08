import type { MediaCaptureKind } from "~/types/media/capture.js";

/**
 * Detect browser APIs required by the application's capture pipeline.
 *
 * @description
 * Audio uses a PCM worklet; video uses a canvas bridge and an audio graph.
 * This check neither requests permissions nor creates devices or encoders.
 * Missing capture APIs during SSR keep capture actions unavailable.
 *
 * @param kind - Capture source the user intends to start.
 * @return Whether all required native entry points are callable.
 */
export default function (kind: MediaCaptureKind): boolean {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.mediaDevices?.getUserMedia !== "function"
  ) {
    return false;
  }
  if (kind === "photo") {
    return true;
  }
  if (typeof AudioContext !== "function") {
    return false;
  }
  if (kind === "audio") {
    return typeof AudioWorkletNode === "function";
  }
  return (
    typeof MediaRecorder === "function" &&
    typeof MediaRecorder.isTypeSupported === "function" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function" &&
    (kind !== "screen" ||
      typeof navigator.mediaDevices.getDisplayMedia === "function")
  );
}
