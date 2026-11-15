<template>
  <button
    class="media_preview"
    type="button"
    ref="previewRef"
    :aria-label="props.label"
    :disabled="props.disabled"
    @click="emit('click', $event)"
  >
    <img
      alt=""
      v-if="props.src"
      ref="previewImageRef"
      :src="props.src"
    >
    <UiIcon
      icon="photo"
      v-else
    />
    <span
      class="text_small"
      v-if="props.isLoading"
      >{{
        t("loading")
      }}</span
    >
    <slot />
  </button>
</template>

<i18n
  lang="json"
  src="./UiMediaPreview.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  useEventListener,
  useI18n,
  useIntersectionObserver,
  useTemplateRef,
} from "#imports";

import type { UiMediaPreviewProps } from "./types.js";

import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const props = defineProps<UiMediaPreviewProps>();
const emit = defineEmits<{
  click: [
    event: MouseEvent,
  ];
  resize: [];
  visibilityChange: [
    visible: boolean,
  ];
}>();
defineSlots<{
  default?: () => unknown;
}>();
const { t } = useI18n({
  useScope: "local",
});
const previewRef = useTemplateRef<HTMLButtonElement>("previewRef");
const previewImageRef = useTemplateRef<HTMLImageElement>("previewImageRef");

useIntersectionObserver(previewRef, ([entry]) => {
  emit("visibilityChange", Boolean(entry?.isIntersecting));
});
useEventListener(previewImageRef, "load", () => {
  emit("resize");
});
</script>

<style scoped>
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
  background: var(--ui-container-bg);
  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-3);
  img {
    max-width: 100%;
    max-height: var(--s-18);
    object-fit: contain;
  }
}
</style>
