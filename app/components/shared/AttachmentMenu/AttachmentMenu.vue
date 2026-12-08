<template>
  <div class="attachment_menu">
    <UiDropdown
      class="attachment_dropdown"
      v-model:open="menuOpen"
      @open-change="onOpenChange"
    >
      <template #trigger="{ open, panelId, toggle }">
        <UiButton
          :aria-controls="panelId"
          :aria-expanded="open"
          :content-align="'left'"
          :data-action-log="props.actionLogs?.open"
          :data-tutorial-target="props.tutorialTarget"
          :disabled="props.disabled"
          :icon="{
            icon: 'attach_file',
          }"
          :no-background="true"
          :no-border="true"
          @click="toggle"
          >{{
            t("add_attachment")
          }}</UiButton
        >
      </template>
      <UiButton
        v-if="captureSupport.audio"
        :content-align="'left'"
        :data-action-log="props.actionLogs?.audio"
        :icon="{
          icon: 'mic',
        }"
        :no-background="true"
        :no-border="true"
        :size="'--s-13'"
        @click="capture('audio')"
        >{{
          t("audio")
        }}</UiButton
      >
      <UiButton
        v-if="captureSupport.photo"
        :content-align="'left'"
        :data-action-log="props.actionLogs?.photo"
        :icon="{
          icon: 'photo_camera',
        }"
        :no-background="true"
        :no-border="true"
        :size="'--s-13'"
        @click="capture('photo')"
        >{{
          t("photo")
        }}</UiButton
      >
      <UiButton
        v-if="captureSupport.video"
        :content-align="'left'"
        :data-action-log="props.actionLogs?.video"
        :icon="{
          icon: 'videocam',
        }"
        :no-background="true"
        :no-border="true"
        :size="'--s-13'"
        @click="capture('video')"
        >{{
          t("video")
        }}</UiButton
      >
      <UiButton
        v-if="captureSupport.screen"
        :content-align="'left'"
        :data-action-log="props.actionLogs?.screen"
        :icon="{
          icon: 'screen_record',
        }"
        :no-background="true"
        :no-border="true"
        :size="'--s-13'"
        @click="openScreenOptions"
        >{{
          t("screen")
        }}</UiButton
      >
      <UiButton
        :content-align="'left'"
        :data-action-log="props.actionLogs?.choosePhoto"
        :icon="{
          icon: 'photo',
        }"
        :no-background="true"
        :no-border="true"
        :size="'--s-13'"
        @click="choose('image/*')"
        >{{
          t("choose_photo")
        }}</UiButton
      >
      <UiButton
        :content-align="'left'"
        :data-action-log="props.actionLogs?.chooseVideo"
        :icon="{
          icon: 'videocam',
        }"
        :no-background="true"
        :no-border="true"
        :size="'--s-13'"
        @click="choose('video/*')"
        >{{
          t("choose_video")
        }}</UiButton
      >
      <UiButton
        :content-align="'left'"
        :data-action-log="props.actionLogs?.chooseFile"
        :icon="{
          icon: 'attach_file',
        }"
        :no-background="true"
        :no-border="true"
        :size="'--s-13'"
        @click="choose('')"
        >{{
          t("choose_file")
        }}</UiButton
      >
    </UiDropdown>
    <input
      class="a11y_visible"
      multiple
      tabindex="-1"
      type="file"
      ref="inputRef"
      :accept="accept"
      :aria-label="t('choose_file')"
      @cancel="pickerCancelled"
      @change="filesChosen"
    >
    <UiDialog
      actions-direction="column"
      v-model="screenOptions"
    >
      <template #header="{ titleId }">
        <h2 :id="titleId">{{ t("screen") }}</h2>
      </template>
      <template #default>
        <UiCheckbox
          :label="t('microphone')"
          :model-value="screenMicrophone"
          @update:model-value="setMicrophone"
        />
        <p>{{ t("screen_audio_hint") }}</p>
      </template>
      <template #primary-action>
        <UiButton
          :data-action-log="props.actionLogs?.screenStart"
          :icon="{
            icon: 'screen_record',
          }"
          :wrap-text="true"
          @click="startScreen"
          >{{
            t("choose_screen")
          }}</UiButton
        >
      </template>
      <template #actions>
        <UiButton
          :no-background="true"
          @click="screenOptions = false"
          >{{
            t("cancel")
          }}</UiButton
        >
      </template>
    </UiDialog>
  </div>
</template>

<i18n
  lang="json"
  src="./AttachmentMenu.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { nextTick, onMounted, shallowRef, useTemplateRef, watch } from "vue";
import { useI18n } from "#imports";

import type { MediaCaptureKind } from "~/types/media/capture.js";
import type { AttachmentMenuProps } from "./types.js";

import isCaptureSupported from "~/utils/media/isCaptureSupported.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";

const props = defineProps<AttachmentMenuProps>();
const emit = defineEmits<{
  files: [
    files: File[],
  ];
  busy: [
    busy: boolean,
  ];
  capture: [
    kind: MediaCaptureKind,
    microphone?: boolean,
  ];
  microphoneChange: [
    enabled: boolean,
  ];
  pickerClosed: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
// Reset after every selection so choosing the same file again emits change.
const inputRef = useTemplateRef<HTMLInputElement>("inputRef");
// Each picker opening chooses its own media filter without changing the form.
const accept = shallowRef("");
// These three transient states jointly keep the caller's input UI open.
const pickerOpen = shallowRef(false);
const menuOpen = shallowRef(false);
const screenOptions = shallowRef(false);
// Capture preferences are passed to the caller without acquiring devices here.
const screenMicrophone = shallowRef(false);
const captureSupport = shallowRef<Record<MediaCaptureKind, boolean>>({
  audio: false,
  photo: false,
  video: false,
  screen: false,
});

/**
 * Refresh capture choices without acquiring devices or requesting permissions.
 *
 * @description Runs after hydration and before displaying the menu.
 */
function refreshCaptureSupport() {
  captureSupport.value = {
    audio: isCaptureSupported("audio"),
    photo: isCaptureSupported("photo"),
    video: isCaptureSupported("video"),
    screen: isCaptureSupported("screen"),
  };
}
onMounted(refreshCaptureSupport);

/**
 * Synchronize dropdown state when it closes through its own keyboard handling.
 *
 * @param open - Current dropdown visibility.
 */
function onOpenChange(open: boolean) {
  if (open) {
    refreshCaptureSupport();
  }
  menuOpen.value = open;
}

/**
 * Emit capture intent synchronously within the initiating user action.
 *
 * @param kind - Chosen recording or camera source.
 */
function capture(kind: MediaCaptureKind) {
  if (props.disabled || !isCaptureSupported(kind)) {
    return;
  }
  menuOpen.value = false;
  emit("capture", kind);
}

/**
 * Collect display recording preferences before opening the browser picker.
 *
 * @description
 * Source access remains with the consumer's capture handler.
 */
function openScreenOptions() {
  if (props.disabled || !isCaptureSupported("screen")) {
    return;
  }
  menuOpen.value = false;
  screenMicrophone.value = false;
  screenOptions.value = true;
}

/**
 * Submit display capture preferences within the start button's activation.
 *
 * @description
 * No asynchronous boundary precedes the consumer's display source request.
 */
function startScreen() {
  if (props.disabled || !isCaptureSupported("screen")) {
    return;
  }
  screenOptions.value = false;
  emit("capture", "screen", screenMicrophone.value);
}

/**
 * Accept a screen microphone preference and report its semantic change.
 *
 * @param value - Whether the next display capture should include a microphone.
 */
function setMicrophone(value: boolean) {
  if (value === screenMicrophone.value) {
    return;
  }
  emit("microphoneChange", value);
  screenMicrophone.value = value;
}

/**
 * Open the native multi-file picker with the selected media filter.
 *
 * @param type - File input accept value; empty permits arbitrary files.
 * @return Completion of applying the filter and requesting the picker.
 */
async function choose(type: string) {
  if (props.disabled) {
    return;
  }
  accept.value = type;
  pickerOpen.value = true;
  menuOpen.value = false;
  // Apply the chosen accept filter to the native input before opening its picker.
  await nextTick();
  inputRef.value?.click();
}

/**
 * Release picker busy state after native cancellation.
 *
 * @description
 * Consumers may restore their input focus through pickerClosed.
 */
function pickerCancelled() {
  pickerOpen.value = false;
  emit("pickerClosed");
}

/**
 * Pass selected files to their owner and reset the native input.
 *
 * @param event - Change event from this component's file input.
 */
function filesChosen(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = [
    ...(input.files ?? []),
  ];
  input.value = "";
  pickerOpen.value = false;
  emit("files", files);
  emit("pickerClosed");
}

watch(
  [
    menuOpen,
    pickerOpen,
    screenOptions,
  ],
  (values) => {
    emit("busy", values.some(Boolean));
  },
  {
    flush: "sync",
  },
);
</script>

<style scoped>
.attachment_menu {
  width: 100%;

  .attachment_dropdown {
    width: 100%;
  }
}
</style>
