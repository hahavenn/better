<template>
  <div class="note_file">
    <UiMediaPreview
      data-action-log="noteItem.media.open"
      v-if="type === 'image' || type === 'video'"
      :aria-busy="isChecking"
      :disabled="isChecking"
      :is-loading="isPreparing"
      :label="
        t('open', {
          name: file.name,
        })
      "
      :src="preview"
      @click="open"
      @resize="emit('resize')"
      @visibility-change="preparePreview"
    >
      <span class="file_name text_small">
        <UiIcon icon="attach_file" />
        <span class="file_label">
          <span
            class="file_title text_small"
            :title="file.name"
            >{{
              file.name
            }}</span
          >
          <span class="file_size text_small">({{ sizeLabel }})</span>
        </span>
      </span>
    </UiMediaPreview>
    <template v-else-if="type === 'audio'">
      <UiAudioPlayer
        :label="
          t('audio', {
            name: file.name,
          })
        "
        :src="url"
        @pause="logAudioPause"
        @play="logAudio"
        @rate-change="logAudioRateChange"
        @seek="logAudioSeek"
      />
      <span class="file_name text_small">
        <UiIcon icon="attach_file" />
        <span class="file_label">
          <span
            class="file_title text_small"
            :title="file.name"
            >{{
              file.name
            }}</span
          >
          <span class="file_size text_small">({{ sizeLabel }})</span>
        </span>
      </span>
    </template>
    <a
      class="file_name text_small"
      rel="noopener noreferrer"
      v-else
      :data-action-log="
        type === 'pdf' ? 'noteItem.pdf.open' : 'noteItem.download'
      "
      :href="type === 'pdf' ? url : downloadUrl"
      :target="type === 'pdf' ? '_blank' : undefined"
    >
      <UiIcon icon="attach_file" />
      <span class="file_label">
        <span
          class="file_title text_small"
          :title="file.name"
          >{{
            file.name
          }}</span
        >
        <span class="file_size text_small">({{ sizeLabel }})</span>
      </span>
    </a>
    <UiMediaPreviewDialog
      v-if="isOpen && (type === 'image' || type === 'video')"
      v-model="isOpen"
      :src="url"
      :title="file.name"
      :type="type"
    >
      <template #footer>
        <UiLinkButton
          data-action-log="noteItem.download"
          download
          external
          no-prefetch
          style="width: fit-content;"
          :icon="{
            icon: 'download',
          }"
          :no-background="true"
          :size="'--s-13'"
          :to="downloadUrl"
          >{{
            t("download")
          }}</UiLinkButton
        >
      </template>
    </UiMediaPreviewDialog>
  </div>
</template>

<i18n
  lang="json"
  src="./NoteItemFile.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, onBeforeUnmount, shallowRef } from "vue";
import { useI18n } from "#imports";

import type { FileMetadata } from "~~/shared/types/files.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import formatSize from "~/utils/files/formatSize.js";

import usePreviewsStore from "~/stores/previews/index.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

import UiAudioPlayer from "~/components/ui/AudioPlayer/UiAudioPlayer.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiMediaPreview from "~/components/ui/MediaPreview/UiMediaPreview.vue";
import UiMediaPreviewDialog from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

const emit = defineEmits<{
  resize: [];
}>();
const props = defineProps<{
  file: FileMetadata;
  type: NoteItemBase["type"];
}>();
const { t, locale } = useI18n({
  useScope: "local",
});
const previews = usePreviewsStore();
const request = useSafeFetch();
const preview = shallowRef<string | null>(null);
const isPreparing = shallowRef(false);
const isChecking = shallowRef(false);
const isOpen = shallowRef(false);
let requested = false;
let visible = false;
let alive = true;
let previewController: AbortController | null = null;
const url = computed(() => FILE_ENDPOINTS.CONTENT(props.file.id));
const downloadUrl = computed(() => FILE_ENDPOINTS.CONTENT(props.file.id, true));
const sizeLabel = computed(() => formatSize(props.file.size, locale.value));

function preparePreview(isVisible: boolean) {
  visible = isVisible;
  if (!visible) {
    requested = false;
    previewController?.abort();
    previewController = null;
    isPreparing.value = false;
  }
  if (
    !visible ||
    requested ||
    (props.type !== "image" && props.type !== "video")
  ) {
    return;
  }
  requested = true;
  isPreparing.value = true;
  const controller = new AbortController();
  previewController = controller;
  previews
    .get(props.file, props.type, () => alive && visible, controller.signal)
    .then((result) => {
      if (
        alive &&
        previewController === controller &&
        !controller.signal.aborted
      ) {
        preview.value = result;
        isPreparing.value = false;
      }
    });
}
onBeforeUnmount(() => {
  alive = false;
  previewController?.abort();
  previewController = null;
});
async function open() {
  if (isChecking.value) {
    return;
  }
  isChecking.value = true;
  const result = await request(url.value, {
    method: "HEAD",
  });
  isChecking.value = false;
  if (result.ok && alive) {
    isOpen.value = true;
  }
}
function logAudio() {
  globalThis.betterActionLogger?.add("noteItem.audio.play");
}
function logAudioPause() {
  globalThis.betterActionLogger?.add("noteItem.audio.pause");
}
function logAudioSeek() {
  globalThis.betterActionLogger?.add("noteItem.audio.seek");
}
function logAudioRateChange() {
  globalThis.betterActionLogger?.add("noteItem.audio.rate.change");
}
</script>

<style scoped>
.note_file {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
  min-width: 0;
  a {
    color: inherit;
    overflow-wrap: anywhere;
  }
  .file_name {
    display: flex;
    gap: var(--s-3);
    align-items: center;
    min-width: 0;
    max-width: 100%;
    opacity: 0.75;
    .file_label {
      display: flex;
      gap: var(--s-3);
      min-width: 0;
    }
    .file_title {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .file_size {
      flex-shrink: 0;
      white-space: nowrap;
    }
    :deep(svg) {
      width: var(--s-20);
      height: var(--s-20);
      fill: currentColor !important;
    }
  }
}
</style>
