<template>
  <div class="note_attachment_menu">
    <SharedAttachmentMenu
      :action-logs="{
        open: 'noteItem.attach.open',
        audio: 'noteRecording.audio.start',
        photo: 'noteRecording.photo.open',
        video: 'noteRecording.video.open',
        screen: 'noteRecording.screen.open',
        choosePhoto: 'noteItem.attach.photo.open',
        chooseVideo: 'noteItem.attach.video.open',
        chooseFile: 'noteItem.attach.file.open',
        screenStart: 'noteRecording.screen.start',
      }"
      :disabled="props.disabled"
      :tutorial-target="NOTES_TUTORIAL_TARGETS.ATTACH_FILES"
      @busy="menuBusy = $event"
      @capture="capture"
      @files="emit('files', $event)"
      @microphone-change="logMicrophoneChange"
      @picker-closed="emit('pickerClosed')"
    />
    <CaptureDialog :note-id="props.noteId" />
  </div>
</template>

<script
  lang="ts"
  setup
>
import { onMounted, shallowRef, watch } from "vue";

import type { MediaCaptureKind } from "~/types/media/capture.js";

import { NOTES_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/notes.js";

import useRecordingsStore from "~/stores/spaces/values/notes/recordings/index.js";

import SharedAttachmentMenu from "~/components/shared/AttachmentMenu/AttachmentMenu.vue";
import CaptureDialog from "~/components/spaces/content/notes/recordings/CaptureDialog.vue";

const props = defineProps<{
  noteId: string;
  spaceId: string;
  disabled: boolean;
}>();
const emit = defineEmits<{
  files: [
    files: File[],
  ];
  busy: [
    busy: boolean,
  ];
  selected: [];
  pickerClosed: [];
}>();
const store = useRecordingsStore();
// Menu UI and the note-owned capture dialog jointly keep its input expanded.
const menuBusy = shallowRef(false);

onMounted(() => {
  store.restore();
});

/**
 * Route accepted capture intent to the note-owned recording store.
 *
 * @param kind - Source chosen in the shared attachment menu.
 * @param microphone - Optional screen microphone preference.
 */
function capture(kind: MediaCaptureKind, microphone?: boolean) {
  if (props.disabled) {
    return;
  }
  emit("selected");
  // Keep source acquisition synchronous with the browser's user activation.
  store.start(kind, props.noteId, props.spaceId, microphone);
}

/**
 * Log the accepted screen microphone preference in its feature context.
 *
 * @description
 * The shared menu supplies no Notes-specific action semantics.
 */
function logMicrophoneChange() {
  globalThis.betterActionLogger?.add("noteRecording.microphone.change");
}

watch(
  [
    menuBusy,
    () => store.current?.noteId === props.noteId,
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
.note_attachment_menu {
  width: 100%;
}
</style>
