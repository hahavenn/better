<template>
  <UiDialog
    :close-action-log="props.actionLogs?.close"
    :fullscreen="props.kind === 'screen' ? false : 'mobile-tablet'"
    :is-loading="props.kind !== 'photo' && props.status === 'finalizing'"
    :model-value="true"
    @update:model-value="emit('requestClose')"
  >
    <template #header="{ titleId }">
      <h2 :id="titleId">{{ props.title }}</h2>
    </template>
    <template #default>
      <UiSelect
        v-if="props.kind !== 'screen' && cameras.length > 1"
        :disabled="props.status !== 'preparing'"
        :label="t('camera')"
        :label-visible="true"
        :model-value="selectedCamera"
        :options="cameraOptions"
        @selected="changeCamera"
      />
      <UiContainer
        class="capture_preview"
        padding="var(--s-0)"
        :blocking="false"
        :is-loading="previewLoading"
      >
        <video
          autoplay
          class="capture_video"
          muted
          playsinline
          ref="videoRef"
          :aria-label="t('camera_preview')"
        />
      </UiContainer>
      <div
        class="capture_status"
        v-if="props.kind !== 'photo'"
      >
        <p role="status">
          <span
            :class="{
              a11y_visible: props.kind === 'video',
            }"
            >{{
              t(`statuses.${props.status}`)
            }}</span
          >
          <template v-if="props.kind === 'screen'"> · </template>
          {{ formatDuration(props.duration) }}
        </p>
        <UiCheckbox
          class="capture_microphone"
          v-if="
            [
              'preparing',
              'paused',
            ].includes(props.status)
          "
          :fit-content="true"
          :label="t('microphone')"
          :model-value="props.microphone"
          @update:model-value="setMicrophone"
        />
      </div>
      <p
        class="text_small"
        v-if="props.kind === 'screen'"
      >
        {{ t(props.microphone ? "microphone_on" : "microphone_off") }} ·
        {{ t(props.sourceAudio ? "source_audio_on" : "source_audio_off") }}
      </p>
      <p
        role="status"
        v-if="props.issue"
      >
        {{ props.issue }}
      </p>
    </template>
    <template #actions>
      <UiButton
        :data-action-log="props.actionLogs?.close"
        :disabled="props.kind !== 'photo' && props.status === 'finalizing'"
        :no-background="true"
        @click="emit('requestClose')"
      >
        {{ t("cancel") }}
      </UiButton>
      <UiButton
        v-if="props.status === 'recording'"
        :data-action-log="props.actionLogs?.pause"
        :icon="{
          icon: 'pause',
        }"
        :no-background="true"
        @click="emit('pause')"
        >{{
          t("pause")
        }}</UiButton
      >
      <UiButton
        v-else-if="props.status === 'paused'"
        :data-action-log="props.actionLogs?.resume"
        :icon="{
          icon: 'play_arrow',
        }"
        :no-background="true"
        @click="emit('resume')"
        >{{
          t("resume")
        }}</UiButton
      >
    </template>
    <template #primary-action>
      <UiButton
        v-if="props.kind === 'photo'"
        :data-action-log="props.actionLogs?.takePhoto"
        :disabled="props.status !== 'preparing'"
        :icon="{
          icon: 'photo_camera',
        }"
        @click="takePhoto"
        >{{
          t("take_photo")
        }}</UiButton
      >
      <UiButton
        v-else-if="props.status === 'preparing'"
        :data-action-log="props.actionLogs?.record"
        :icon="{
          icon: 'videocam',
        }"
        @click="emit('record')"
        >{{
          t("record")
        }}</UiButton
      >
      <UiButton
        v-if="
          [
            'recording',
            'paused',
          ].includes(props.status)
        "
        :data-action-log="props.actionLogs?.finish"
        :icon="{
          icon: 'stop',
        }"
        @click="emit('finish')"
        >{{
          t("finish")
        }}</UiButton
      >
    </template>
  </UiDialog>
</template>

<i18n
  lang="json"
  src="./MediaCaptureDialog.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, shallowRef, useTemplateRef, watch } from "vue";
import { useEventListener, useI18n } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types.js";
import type { MediaCaptureDialogProps } from "./types.js";

import formatDuration from "~/utils/media/formatDuration.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiContainer from "~/components/ui/Container/UiContainer.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const props = defineProps<MediaCaptureDialogProps>();
const emit = defineEmits<{
  requestClose: [];
  takePhoto: [
    video: HTMLVideoElement,
  ];
  record: [];
  pause: [];
  resume: [];
  finish: [];
  cameraChange: [
    deviceId: string,
  ];
  microphoneChange: [
    enabled: boolean,
  ];
}>();
const { t } = useI18n({
  useScope: "local",
});
// The element borrows the caller's stream; it never owns its device tracks.
const videoRef = useTemplateRef<HTMLVideoElement>("videoRef");
const previewReady = shallowRef(false);
const previewLoading = computed(
  () =>
    (props.kind === "photo" || props.kind === "video") &&
    !previewReady.value &&
    !props.issue &&
    (props.status === "requesting" || props.status === "preparing"),
);
const cameras = shallowRef<MediaDeviceInfo[]>([]);
const cameraOptions = computed(() =>
  cameras.value.map((camera, index) => ({
    id: camera.deviceId,
    name:
      camera.label ||
      t("camera_number", {
        number: index + 1,
      }),
  })),
);
const selectedCamera = computed(
  () =>
    cameraOptions.value.find(
      (camera) =>
        camera.id === props.stream?.getVideoTracks()[0]?.getSettings().deviceId,
    ) ?? null,
);

// Attach after the current video element is rendered. Cleanup detaches only
// this borrowed stream; stopping its device tracks remains the caller's job.
watch(
  [
    videoRef,
    () => props.stream,
  ],
  ([video, stream], _, onCleanup) => {
    previewReady.value = false;
    if (video) {
      const updateReadiness = () => {
        previewReady.value = Boolean(
          stream &&
            props.stream === stream &&
            video.srcObject === stream &&
            video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
            video.videoWidth > 0 &&
            video.videoHeight > 0,
        );
      };
      const stopReadinessListener = useEventListener(
        video,
        [
          "loadeddata",
          "canplay",
          "emptied",
        ],
        updateReadiness,
      );
      video.srcObject = stream;
      updateReadiness();
      onCleanup(() => {
        stopReadinessListener();
        previewReady.value = false;
        video.srcObject = null;
      });
    }
  },
  {
    immediate: true,
    flush: "post",
  },
);

// Enumeration cannot restore stale options after source replacement or unmount.
watch(
  () => props.stream,
  async (stream, _, onCleanup) => {
    let current = true;
    onCleanup(() => {
      current = false;
    });
    cameras.value = [];
    if (
      !stream ||
      props.kind === "screen" ||
      !navigator.mediaDevices?.enumerateDevices
    ) {
      return;
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      if (current) {
        cameras.value = devices.filter(
          (device) => device.kind === "videoinput",
        );
      }
    } catch {
      if (current) {
        cameras.value = [];
      }
    }
  },
  {
    immediate: true,
  },
);

/**
 * Request a different camera before recording begins.
 *
 * @param camera - Accepted camera option from the shared select.
 */
function changeCamera(camera: UiSelectOption) {
  if (props.status === "preparing" && camera.id !== selectedCamera.value?.id) {
    emit("cameraChange", camera.id);
  }
}

/**
 * Request a microphone preference change without acquiring any hardware.
 *
 * @param enabled - Preference for the next capture segment.
 */
function setMicrophone(enabled: boolean) {
  if (enabled !== props.microphone) {
    emit("microphoneChange", enabled);
  }
}

/**
 * Supply the live frame element to the caller's photo encoder.
 *
 * @description
 * Pixel encoding and camera release remain with the capture owner.
 */
function takePhoto() {
  if (props.status === "preparing" && videoRef.value) {
    emit("takePhoto", videoRef.value);
  }
}
</script>

<style scoped>
.capture_preview.ui_container {
  --loader-outline-offset: var(--s-0);

  border: 0;
  border-radius: var(--br-1);
}

.capture_status {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: var(--s-8);

  p {
    font-variant-numeric: tabular-nums;
  }

  .capture_microphone {
    flex-shrink: 0;
  }
}

.capture_video {
  display: block;
  width: 100%;
  max-height: 60dvh;
  object-fit: contain;
  background: var(--surface-page);
  border-radius: var(--br-1);
}
</style>
