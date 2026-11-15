<template>
  <div class="note_file">
    <button
      class="media_preview"
      data-action-log="noteItem.media.open"
      type="button"
      v-if="type === 'image' || type === 'video'"
      ref="previewRef"
      :aria-busy="isChecking"
      :aria-label="
        t('open', {
          name: file.name,
        })
      "
      :disabled="isChecking"
      @click="open"
    >
      <img
        alt=""
        v-if="preview"
        ref="previewImageRef"
        :src="preview"
      >
      <UiIcon
        icon="photo"
        v-else
      />
      <span
        class="text_small"
        v-if="isPreparing"
        >{{
          t("loading")
        }}</span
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
    </button>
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
import {
  useEventListener,
  useI18n,
  useIntersectionObserver,
  useTemplateRef,
} from "#imports";

import type { FileMetadata } from "~~/shared/types/files.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import formatSize from "~/utils/files/formatSize.js";

import usePreviewsStore from "~/stores/previews/index.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

import UiAudioPlayer from "~/components/ui/AudioPlayer/UiAudioPlayer.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiMediaPreviewDialog from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

const emit = defineEmits<{
  resize: [];
}>();
const previewImageRef = useTemplateRef<HTMLImageElement>("previewImageRef");
const props = defineProps<{
  file: FileMetadata;
  type: NoteItemBase["type"];
}>();
const { t, locale } = useI18n({
  useScope: "local",
});
const previews = usePreviewsStore();
const request = useSafeFetch();
const previewRef = useTemplateRef<HTMLButtonElement>("previewRef");
const preview = shallowRef<string | null>(null);
const isPreparing = shallowRef(false);
const isChecking = shallowRef(false);
const isOpen = shallowRef(false);
let requested = false;
let visible = false;
let alive = true;
const url = computed(() => FILE_ENDPOINTS.CONTENT(props.file.id));
const downloadUrl = computed(() => FILE_ENDPOINTS.CONTENT(props.file.id, true));
const sizeLabel = computed(() => formatSize(props.file.size, locale.value));

useIntersectionObserver(previewRef, ([entry]) => {
  visible = Boolean(entry?.isIntersecting);
  if (!visible) {
    requested = false;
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
  previews
    .get(props.file, props.type, () => alive && visible)
    .then((result) => {
      if (alive) {
        preview.value = result;
        isPreparing.value = false;
      }
    });
});
onBeforeUnmount(() => {
  alive = false;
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
useEventListener(previewImageRef, "load", () => {
  emit("resize");
});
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
  .media_preview {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--s-5);
    width: 100%;
    padding: var(--s-5);
    color: inherit;
    font: inherit;
    overflow-wrap: anywhere;
    cursor: pointer;
    background: var(--plt-neutral-bg-hover);
    border: var(--s-1) solid var(--plt-neutral-border-default);
    border-radius: var(--br-3);
    img {
      max-width: 100%;
      max-height: var(--s-18);
      object-fit: contain;
    }
  }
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
