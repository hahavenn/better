<template>
  <MediaCaptureDialog
    kind="photo"
    :action-logs="{
      close: 'profile.avatar.camera.close',
      takePhoto: 'profile.avatar.camera.take',
    }"
    :duration="0"
    :issue="issue"
    :microphone="false"
    :source-audio="false"
    :status="status"
    :stream="stream"
    :title="t('title')"
    @camera-change="changeCamera"
    @request-close="close"
    @take-photo="takePhoto"
  />
</template>

<i18n
  lang="json"
  src="./ProfileAvatarCamera.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { onMounted, onScopeDispose, shallowRef } from "vue";
import { useEventListener, useI18n } from "#imports";

import type { MediaCaptureStatus } from "~/types/media/capture.js";

import MediaCaptureDialog from "~/components/shared/MediaCaptureDialog/MediaCaptureDialog.vue";

const emit = defineEmits<{
  close: [];
  photo: [
    photo: Blob,
  ];
}>();
const { t } = useI18n({
  useScope: "local",
});
const stream = shallowRef<MediaStream | null>(null);
const status = shallowRef<MediaCaptureStatus>("requesting");
const issue = shallowRef<string | null>(null);
let active = true;
let generation = 0;
let stopEndedListener: (() => void) | null = null;

/**
 * Release this dialog's borrowed preview source and owned camera tracks.
 */
function releaseStream() {
  stopEndedListener?.();
  stopEndedListener = null;
  const previous = stream.value;
  stream.value = null;
  for (const track of previous?.getTracks() ?? []) {
    track.stop();
  }
}

/**
 * Invalidate pending device requests and encoding before releasing the camera.
 */
function dispose() {
  active = false;
  generation += 1;
  releaseStream();
}
onScopeDispose(dispose);

/**
 * Close the capture without changing the profile's existing photo draft.
 */
function close() {
  dispose();
  emit("close");
}

/**
 * Acquire a video-only source and discard any permission result arriving late.
 *
 * @param deviceId - Exact camera selected by the user; omission prefers selfie.
 * @return Completion of camera access or a localized error in this dialog.
 */
async function acquireCamera(deviceId?: string) {
  if (!active) {
    return;
  }
  const operation = ++generation;
  releaseStream();
  status.value = "requesting";
  issue.value = null;
  try {
    const acquired = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: deviceId
        ? {
            deviceId: {
              exact: deviceId,
            },
          }
        : {
            facingMode: "user",
          },
    });
    if (!active || operation !== generation) {
      for (const track of acquired.getTracks()) {
        track.stop();
      }
      return;
    }
    stream.value = acquired;
    const track = acquired.getVideoTracks()[0];
    if (!track || track.readyState === "ended") {
      releaseStream();
      issue.value = t("unavailable");
      return;
    }
    status.value = "preparing";
    stopEndedListener = useEventListener(track, "ended", () => {
      generation += 1;
      releaseStream();
      status.value = "requesting";
      issue.value = t("interrupted");
    });
  } catch (error) {
    if (!active || operation !== generation) {
      return;
    }
    releaseStream();
    switch (error instanceof DOMException ? error.name : null) {
      case "NotAllowedError":
      case "SecurityError":
        issue.value = t("denied");
        break;
      case "NotFoundError":
      case "NotReadableError":
      case "OverconstrainedError":
        issue.value = t("unavailable");
        break;
      default:
        issue.value = t("failed");
    }
  }
}
onMounted(() => {
  acquireCamera();
});

/**
 * Replace the live source before capturing a frame.
 *
 * @param deviceId - Camera accepted by the shared selector.
 */
function changeCamera(deviceId: string) {
  if (!active || status.value !== "preparing") {
    return;
  }
  globalThis.betterActionLogger?.add("profile.avatar.camera.change");
  acquireCamera(deviceId);
}

/**
 * Encode one ready frame and release the camera before opening the editor.
 *
 * @param video - Live video borrowing this dialog's current camera stream.
 * @return Completion of PNG encoding or recoverable capture failure.
 */
async function takePhoto(video: HTMLVideoElement) {
  if (
    !active ||
    status.value !== "preparing" ||
    !stream.value ||
    video.srcObject !== stream.value ||
    video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ||
    !(video.videoWidth && video.videoHeight)
  ) {
    return;
  }
  const operation = generation;
  const canvas = document.createElement("canvas");
  status.value = "finalizing";
  issue.value = null;
  try {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Photo frame canvas is unavailable");
    }
    context.drawImage(video, 0, 0);
    const photo = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/png");
    });
    if (!active || operation !== generation) {
      return;
    }
    if (!photo) {
      throw new Error("Photo frame encoding failed");
    }
    dispose();
    emit("photo", photo);
  } catch {
    if (active && operation === generation) {
      status.value = "preparing";
      issue.value = t("failed");
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
</script>
