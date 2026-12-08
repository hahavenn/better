<template>
  <MediaCaptureDialog
    v-if="
      record &&
      record.status !== 'preview' &&
      record.status !== 'sending' &&
      !discardOpen &&
      record.kind !== 'audio'
    "
    :action-logs="{
      close: 'noteRecording.delete.request',
      takePhoto: 'noteRecording.photo.take',
      record: 'noteRecording.video.start',
      pause: 'noteRecording.pause',
      resume: 'noteRecording.resume',
      finish: 'noteRecording.finish',
    }"
    :duration="record.duration"
    :issue="record.issue ? $t(`recordings.errors.${record.issue}`) : null"
    :kind="record.kind"
    :microphone="record.microphone"
    :source-audio="record.sourceAudio"
    :status="record.status"
    :stream="store.liveStream"
    :title="t(`titles.${record.kind}`)"
    @camera-change="changeCamera"
    @finish="store.finish(record.id)"
    @microphone-change="setMicrophone"
    @pause="store.pause(record.id)"
    @record="store.recordVideo(record.id)"
    @request-close="requestClose"
    @resume="store.resume(record.id)"
    @take-photo="takePhoto"
  />
  <UiMediaPreviewDialog
    v-if="
      record?.status === 'preview' && store.previewUrl && !requests.isBlocked
    "
    :key="record.id"
    :editable="record.kind === 'photo'"
    :file="store.getPhoto(record.id) ?? undefined"
    :intercept-close="true"
    :model-value="true"
    :on-action="logPhotoAction"
    :replaceable="record.kind === 'photo'"
    :src="store.previewUrl"
    :suspended="discardOpen"
    :title="t(`titles.${record.kind}`)"
    :type="record.kind === 'photo' ? 'image' : 'video'"
    @request-close="requestClose"
  >
    <template #footer="{ closeActions, file, inMenu }">
      <UiButton
        data-action-log="noteRecording.retake"
        v-if="record.kind === 'photo'"
        :content-align="inMenu ? 'left' : 'center'"
        :icon="{
          icon: 'replay',
        }"
        :no-background="true"
        :no-border="inMenu"
        :wrap-text="inMenu"
        @click="
          closeActions();
          retake();
        "
      >
        {{ t("retake") }}
      </UiButton>
      <UiButton
        data-action-log="noteRecording.photo.copy"
        v-if="record.kind === 'photo'"
        :content-align="inMenu ? 'left' : 'center'"
        :icon="{
          icon: 'copy',
        }"
        :is-loading="copying"
        :no-background="true"
        :no-border="inMenu"
        :wrap-text="inMenu"
        @click="
          closeActions();
          copyPhoto(file);
        "
      >
        {{ t("copy") }}
      </UiButton>
      <UiButton
        data-action-log="noteRecording.retake"
        v-if="record.kind !== 'photo'"
        :content-align="inMenu ? 'left' : 'center'"
        :icon="{
          icon: 'replay',
        }"
        :no-background="true"
        :no-border="inMenu"
        :wrap-text="inMenu"
        @click="
          closeActions();
          retake();
        "
      >
        {{ t("rerecord") }}
      </UiButton>
    </template>
    <template #primary-footer="{ file }">
      <UiButton
        data-action-log="noteRecording.send"
        :icon="{
          icon: 'send',
        }"
        @click="store.send(record.id, file ?? undefined)"
      >
        {{ t("add") }}
      </UiButton>
    </template>
  </UiMediaPreviewDialog>
  <UiConfirmDialog
    confirm-action-log="noteRecording.delete.confirm"
    type="danger"
    v-model="discardOpen"
    :cancel-label="t('keep')"
    :confirm-label="t('delete')"
    :description="t('delete_description')"
    :is-loading="deleting"
    :title="t('delete_title')"
    @confirm="discard"
  />
</template>

<i18n
  lang="json"
  src="./CaptureDialog.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, onScopeDispose, shallowRef, watch } from "vue";
import { useI18n } from "#imports";

import copyImage from "~/utils/media/copyImage.js";

import useRequestsStore from "~/stores/requests.js";
import useRecordingsStore from "~/stores/spaces/values/notes/recordings/index.js";

import useToast from "~/composables/useToast.js";

import MediaCaptureDialog from "~/components/shared/MediaCaptureDialog/MediaCaptureDialog.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiMediaPreviewDialog from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

const props = defineProps<{
  noteId: string;
}>();
const { t } = useI18n({
  useScope: "local",
});
const { t: tGlobal } = useI18n({
  useScope: "global",
});
const store = useRecordingsStore();
const requests = useRequestsStore();
const toast = useToast();
const record = computed(() =>
  store.current?.noteId === props.noteId ? store.current : null,
);
const discardOpen = shallowRef(false);
const deleting = shallowRef(false);
const copying = shallowRef(false);
// Clipboard work belongs to this preview, not to a later photo or login.
let copyController: AbortController | null = null;

/**
 * Cancel conversion and suppress late clipboard notifications for old media.
 *
 * @description
 * Browsers cannot cancel an already submitted clipboard write. Its completion
 * must not update a replacement preview or a later authenticated session.
 */
function cancelCopy() {
  copyController?.abort();
  copyController = null;
  copying.value = false;
}

watch(
  [
    () => record.value?.id,
    () => record.value?.status,
    discardOpen,
    () => requests.isBlocked,
  ],
  cancelCopy,
  {
    flush: "sync",
  },
);
onScopeDispose(cancelCopy);

/**
 * Copy the reviewed photo while retaining its preview and original bytes.
 *
 * @return Completion of clipboard writing and its localized result notice.
 */
async function copyPhoto(reviewed: Blob | null = null) {
  const current = record.value;
  if (
    copying.value ||
    discardOpen.value ||
    requests.isBlocked ||
    current?.kind !== "photo" ||
    current.status !== "preview"
  ) {
    return;
  }
  const image = reviewed ?? store.getPhoto(current.id);
  if (!image) {
    return;
  }
  const controller = new AbortController();
  copyController = controller;
  copying.value = true;
  try {
    await copyImage(image, controller.signal);
    if (!controller.signal.aborted) {
      toast.show({
        type: "success",
        description: tGlobal("clipboard.image_copied"),
      });
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      const key =
        error instanceof DOMException && error.name === "NotSupportedError"
          ? "image_unavailable"
          : error instanceof DOMException &&
              (error.name === "NotAllowedError" ||
                error.name === "SecurityError")
            ? "denied"
            : "failed";
      toast.show({
        type: "error",
        description: tGlobal(`clipboard.${key}`),
      });
    }
  } finally {
    if (copyController === controller) {
      copyController = null;
      copying.value = false;
    }
  }
}

function logPhotoAction(action: string) {
  if (action === "edit.open" || action === "replace") {
    cancelCopy();
  }
  globalThis.betterActionLogger?.add(`noteRecording.photo.${action}`);
}

/**
 * Route a camera selection to the note's active capture owner.
 *
 * @param deviceId - Device accepted by the shared camera selector.
 */
function changeCamera(deviceId: string) {
  if (record.value?.status !== "preparing") {
    return;
  }
  globalThis.betterActionLogger?.add("noteRecording.camera.change");
  store.switchCamera(record.value.id, deviceId);
}

/**
 * Apply an accepted microphone preference in the Notes action context.
 *
 * @param value - Whether the next segment should include microphone audio.
 */
function setMicrophone(value: boolean) {
  if (!record.value || record.value.microphone === value) {
    return;
  }
  globalThis.betterActionLogger?.add("noteRecording.microphone.change");
  store.setMicrophone(record.value.id, value);
}

/**
 * Confirm removal of captured material before closing the note's dialog.
 *
 * @return Completion of an immediate discard or pause before confirmation.
 */
async function requestClose() {
  if (!record.value) {
    return;
  }
  if (record.value.status === "finalizing") {
    return;
  }
  if (record.value.duration === 0 && record.value.status !== "preview") {
    await store.discard(record.value.id);
    return;
  }
  await store.pause(record.value.id);
  discardOpen.value = true;
}

/**
 * Delete the note-owned capture after explicit confirmation.
 *
 * @return Completion of draft removal and confirmation closure.
 */
async function discard() {
  if (!record.value || deleting.value) {
    return;
  }
  deleting.value = true;
  try {
    await store.discard(record.value.id);
    discardOpen.value = false;
  } finally {
    deleting.value = false;
  }
}

/**
 * Send the shared live frame element to the note's photo encoder.
 *
 * @param video - Camera preview element supplied by the shared screen.
 */
function takePhoto(video: HTMLVideoElement) {
  if (record.value) {
    store.takePhoto(record.value.id, video);
  }
}

/**
 * Replace a captured result only after its new source is granted.
 *
 * @return Completion of source acquisition and previous-result cleanup.
 */
async function retake() {
  const previous = record.value;
  if (!previous) {
    return;
  }
  // Preserve the old result until the new source has actually been granted.
  await store.start(
    previous.kind,
    previous.noteId,
    previous.spaceId,
    previous.microphone,
  );
  if (store.openId && store.openId !== previous.id) {
    await store.discard(previous.id);
  } else {
    store.showPreview(previous.id);
  }
}
</script>
