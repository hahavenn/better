<template>
  <UiMediaPreviewDialog
    :editable="true"
    :initial-index="initialIndex"
    :is-saving="saving"
    :items="items"
    :load-image="loadImage"
    :model-value="true"
    :on-action="logAction"
    :replaceable="true"
    :save-label="t(props.files?.length ? 'send' : 'save')"
    :save-unchanged="Boolean(props.files?.length)"
    @save="save"
    @update:model-value="emit('close')"
  >
    <template
      v-if="!props.files?.length"
      #footer="{ closeActions, inMenu, item, src }"
    >
      <UiLinkButton
        data-action-log="noteItem.download"
        download
        external
        no-prefetch
        :content-align="inMenu ? 'left' : 'center'"
        :icon="{
          icon: 'download',
        }"
        :no-background="true"
        :no-border="inMenu"
        :to="src || item.src"
        :wrap-text="inMenu"
        @click="closeActions"
        >{{
          t("action.download")
        }}</UiLinkButton
      >
    </template>
    <template #footer-status>
      <p
        role="alert"
        v-if="error"
      >
        {{ error }}
      </p>
    </template>
  </UiMediaPreviewDialog>
</template>

<i18n
  lang="json"
  src="./MediaReview.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { onScopeDispose, shallowRef, watch } from "vue";
import { useI18n } from "#imports";

import type {
  UiMediaPreviewItem,
  UiMediaPreviewOutput,
} from "~/components/ui/MediaPreviewDialog/types.js";
import type { MediaReviewProps } from "./types.js";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import createTarget from "~/utils/spaces/values/notes/uploads/createTarget.js";
import readTarget from "~/utils/spaces/values/notes/uploads/readTarget.js";
import getItemType from "~~/shared/helpers/files/getItemType.js";

import useRequestsStore from "~/stores/requests.js";
import useUploadsStore from "~/stores/uploads/index.js";

import useSafeFetch from "~/composables/useSafeFetch.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiMediaPreviewDialog from "~/components/ui/MediaPreviewDialog/UiMediaPreviewDialog.vue";

const props = defineProps<MediaReviewProps>();
const emit = defineEmits<{
  close: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
const request = useSafeFetch();
const requests = useRequestsStore();
const uploads = useUploadsStore();
const owner = new AbortController();
const session = requests.getSignal();
const urls: string[] = [];
const originals =
  props.noteItems?.filter(
    (item) => item.file && (item.type === "image" || item.type === "video"),
  ) ?? [];
const items: UiMediaPreviewItem[] = props.files?.length
  ? props.files.flatMap((file, index) => {
      const type = getItemType(file.type);
      if (type !== "image" && type !== "video") {
        return [];
      }
      const src = URL.createObjectURL(file);
      urls.push(src);
      return [
        {
          id: String(index),
          title: file.name,
          src,
          file,
          type,
        },
      ];
    })
  : originals.flatMap((item) =>
      item.file && (item.type === "image" || item.type === "video")
        ? [
            {
              id: item.id,
              title: item.file.name,
              src: FILE_ENDPOINTS.CONTENT(item.file.id),
              type: item.type,
              file: null,
            },
          ]
        : [],
    );
const initialIndex = Math.max(
  0,
  items.findIndex((item) => item.id === props.initialItemId),
);
const saving = shallowRef(false);
const error = shallowRef("");

function logAction(action: string) {
  globalThis.betterActionLogger?.add(`noteItem.media.${action}`);
}
async function loadImage(item: UiMediaPreviewItem, signal: AbortSignal) {
  const result = await request<Blob>(item.src, {
    responseType: "blob",
    signal: AbortSignal.any([
      signal,
      owner.signal,
    ]),
  });
  if (result.ok) {
    return result.data;
  }
  return null;
}
async function save(outputs: UiMediaPreviewOutput[]) {
  if (
    saving.value ||
    owner.signal.aborted ||
    session.aborted ||
    requests.isBlocked
  ) {
    return;
  }
  const selected = outputs.filter(
    (output) => output.file && (props.files?.length || output.changed),
  );
  const replacements = selected.map((output) => {
    const original = originals.find((item) => item.id === output.id);
    return (
      props.replacement ??
      (original?.file
        ? {
            itemId: original.id,
            fileId: original.file.id,
          }
        : null)
    );
  });
  if (
    replacements.some(
      (replacement) =>
        replacement &&
        (uploads.tasks.some(
          (task) =>
            task.status !== "complete" &&
            readTarget(task.target)?.replacement?.itemId === replacement.itemId,
        ) ||
          (props.noteItems &&
            !props.noteItems.some(
              (item) =>
                item.id === replacement.itemId &&
                item.file?.id === replacement.fileId,
            ))),
    )
  ) {
    error.value = t("replacement_pending");
    return;
  }
  saving.value = true;
  error.value = "";
  try {
    if (props.files?.length && !props.replacement) {
      const files = selected.flatMap((output) =>
        output.file instanceof File
          ? [
              output.file,
            ]
          : [],
      );
      await uploads.enqueue(
        files,
        createTarget({
          noteId: props.noteId,
          spaceId: props.spaceId,
        }),
      );
    } else {
      await Promise.all(
        selected.map(async (output, index) => {
          const replacement = replacements[index];
          if (!(output.file instanceof File && replacement)) {
            return;
          }
          await uploads.enqueue(
            [
              output.file,
            ],
            createTarget({
              noteId: props.noteId,
              spaceId: props.spaceId,
              replacement,
            }),
          );
        }),
      );
    }
    if (!(owner.signal.aborted || session.aborted)) {
      emit("close");
    }
  } catch {
    if (!(owner.signal.aborted || session.aborted)) {
      error.value = t("failed");
    }
  } finally {
    saving.value = false;
  }
}
watch(
  () => requests.isBlocked,
  (blocked) => {
    if (blocked) {
      owner.abort();
      emit("close");
    }
  },
  {
    flush: "sync",
  },
);
onScopeDispose(() => {
  owner.abort();
  for (const url of urls) {
    URL.revokeObjectURL(url);
  }
});
</script>
