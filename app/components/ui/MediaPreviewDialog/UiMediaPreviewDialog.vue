<template>
  <Teleport to="body">
    <UiTransitionFade leave>
      <div
        aria-modal="true"
        class="media_preview_overlay"
        role="dialog"
        v-if="model"
        :aria-busy="!isReady"
        :aria-labelledby="titleId"
        :class="{
          suspended: props.suspended,
        }"
        :inert="props.suspended"
      >
        <button
          class="preview_backdrop"
          tabindex="-1"
          type="button"
          ref="backdropRef"
          :aria-label="t('close')"
          @click="close(true)"
        />
        <section
          class="preview_panel"
          tabindex="-1"
          ref="panelRef"
          :class="{
            ready: isReady,
          }"
        >
          <div
            class="media_viewer"
            ref="viewerRef"
          >
            <div
              class="viewer_heading"
              ref="headingRef"
            >
              <h2 :id="titleId">{{ props.title }}</h2>
              <UiButton
                class="viewer_close"
                :aria-label="t('close')"
                :icon="{
                  icon: 'close',
                }"
                :no-background="true"
                :square="true"
                @click="close()"
              />
            </div>
            <div class="viewer_content">
              <p
                role="status"
                v-if="failed"
              >
                {{ t("unavailable") }}
              </p>
              <img
                class="original"
                v-else-if="props.type === 'image'"
                ref="originalRef"
                :alt="props.title"
                :src="props.src"
              >
              <video
                autoplay
                class="original"
                controls
                playsinline
                v-else
                ref="originalRef"
                :src="props.src"
              />
            </div>
            <div
              class="viewer_footer"
              v-if="slots.footer"
              ref="footerRef"
            >
              <slot name="footer" />
            </div>
          </div>
        </section>
      </div>
    </UiTransitionFade>
  </Teleport>
</template>

<i18n
  lang="json"
  src="./UiMediaPreviewDialog.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { onBeforeUnmount, onMounted, shallowRef, watch } from "vue";
import {
  nextTick,
  useEventListener,
  useI18n,
  useId,
  useMediaQuery,
  useResizeObserver,
  useTemplateRef,
} from "#imports";

import type { UiMediaPreviewDialogProps } from "./types.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiTransitionFade from "~/components/ui/TransitionFade/UiTransitionFade.vue";

/**
 * Keyboard focus targets within the viewer and its consumer-owned footer.
 */
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "video[controls]",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/**
 * Limit remeasurement when heading wrapping prevents an exact ratio fit.
 */
const MAX_FIT_PASSES = 16;

const props = defineProps<UiMediaPreviewDialogProps>();
const model = defineModel<boolean>({
  required: true,
});
const emit = defineEmits<{
  cancel: [];
  requestClose: [];
}>();
const slots = defineSlots<{
  footer?: () => unknown;
}>();
const { t } = useI18n({
  useScope: "local",
});
const panelRef = useTemplateRef<HTMLElement>("panelRef");
const backdropRef = useTemplateRef<HTMLButtonElement>("backdropRef");
const viewerRef = useTemplateRef<HTMLElement>("viewerRef");
const headingRef = useTemplateRef<HTMLElement>("headingRef");
const footerRef = useTemplateRef<HTMLElement>("footerRef");
const originalRef = useTemplateRef<HTMLImageElement | HTMLVideoElement>(
  "originalRef",
);
const isDesktop = useMediaQuery("(width >= 80rem)");
const aspectRatio = shallowRef<number>();
const failed = shallowRef(false);
const isReady = shallowRef(false);
const titleId = `media-preview-${useId()}-title`;
let previouslyFocused: HTMLElement | null = null;

/**
 * Stop playback before closing, including during the leave transition.
 */
function stopPlayback() {
  const media = originalRef.value;
  if (media instanceof HTMLVideoElement) {
    media.pause();
  }
}

/**
 * Restore focus to the opening control if it still exists.
 *
 * @description
 * Clearing the target makes model-close and unmount cleanup idempotent.
 */
function restoreFocus() {
  if (previouslyFocused && document.contains(previouslyFocused)) {
    previouslyFocused.focus();
  }
  previouslyFocused = null;
}

/**
 * Close the viewer and optionally report a cancellation.
 *
 * @description
 * Intercepted close requests leave the model and source mounted so the caller
 * can confirm disposal before releasing captured media.
 *
 * @param cancelled - Whether Escape or the backdrop initiated closing.
 */
function close(cancelled = false) {
  if (!model.value || props.suspended) {
    return;
  }
  stopPlayback();
  if (props.interceptClose) {
    emit("requestClose");
    return;
  }
  model.value = false;
  if (cancelled) {
    emit("cancel");
  }
}

/**
 * Focus a visible close control while media is preparing or ready.
 *
 * @description
 * The backdrop remains operable before the measured panel is revealed.
 */
function focusViewer() {
  if (props.suspended) {
    return;
  }
  if (isReady.value) {
    panelRef.value?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();
    return;
  }
  backdropRef.value?.focus();
}

/**
 * Handle Escape and keep sequential keyboard focus inside the viewer.
 *
 * @param event - Keyboard event while the viewer is open.
 */
function onKeydown(event: KeyboardEvent) {
  const panel = panelRef.value;
  if (!(model.value && panel) || props.suspended) {
    return;
  }
  const targetDialog =
    event.target instanceof Element
      ? event.target.closest('[role="dialog"], [role="alertdialog"]')
      : null;
  // A confirmation can close before this event reaches the window listener.
  if (targetDialog && !targetDialog.contains(panel)) {
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    close(true);
    return;
  }
  if (event.key !== "Tab") {
    return;
  }
  if (!isReady.value) {
    event.preventDefault();
    backdropRef.value?.focus();
    return;
  }

  const elements = [
    ...panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ];
  const first = elements[0];
  const last = elements.at(-1);
  if (!(first && last)) {
    event.preventDefault();
    panel.focus();
    return;
  }
  const active = document.activeElement;
  if (
    event.shiftKey &&
    (active === first || active === panel || !panel.contains(active))
  ) {
    event.preventDefault();
    last.focus();
    return;
  }
  if (
    !event.shiftKey &&
    (active === last || active === panel || !panel.contains(active))
  ) {
    event.preventDefault();
    first.focus();
  }
}

useEventListener("keydown", onKeydown);

onMounted(() => {
  watch(
    model,
    async (open) => {
      if (!open) {
        stopPlayback();
        restoreFocus();
        return;
      }
      previouslyFocused =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
      await nextTick();
      if (model.value) {
        focusViewer();
      }
    },
    {
      immediate: true,
    },
  );
});

onBeforeUnmount(() => {
  stopPlayback();
  restoreFocus();
});

/**
 * Read intrinsic media dimensions after decoding or metadata changes.
 *
 * @description
 * Proportions belong to the viewer and require no feature metadata or
 * additional image/video requests.
 */
function updateAspectRatio() {
  const media = originalRef.value;
  if (!media) {
    return;
  }
  const width =
    media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
  const height =
    media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
  if (width > 0 && height > 0) {
    aspectRatio.value = width / height;
    return;
  }
  if (
    media instanceof HTMLVideoElement &&
    media.readyState < HTMLMediaElement.HAVE_METADATA
  ) {
    return;
  }
  stopPlayback();
  failed.value = true;
}

/**
 * Fit the viewer's media and controls inside its panel's maximum bounds.
 *
 * @description
 * Remeasure controls after reducing width to include wrapped
 * headings; fall back to maximum width if wrapping exhausts the height.
 * Reveal the panel only after dimensions and the resulting layout are ready.
 */
function fitMedia() {
  if (props.suspended) {
    return;
  }
  const viewer = viewerRef.value;
  const panel = panelRef.value;
  const heading = headingRef.value;
  if (!(viewer && panel && heading && model.value)) {
    isReady.value = false;
    return;
  }
  if (!(failed.value || aspectRatio.value)) {
    isReady.value = false;
    return;
  }
  if (!isDesktop.value || failed.value) {
    viewer.style.removeProperty("--media-width");
    viewer.style.removeProperty("--media-height");
    isReady.value = true;
    return;
  }

  const style = getComputedStyle(panel);
  const horizontal =
    Number.parseFloat(style.paddingLeft) +
    Number.parseFloat(style.paddingRight) +
    Number.parseFloat(style.borderLeftWidth) +
    Number.parseFloat(style.borderRightWidth);
  const vertical =
    Number.parseFloat(style.paddingTop) +
    Number.parseFloat(style.paddingBottom) +
    Number.parseFloat(style.borderTopWidth) +
    Number.parseFloat(style.borderBottomWidth);
  const maxWidth = Math.max(1, Number.parseFloat(style.maxWidth) - horizontal);
  const maxHeight = Number.parseFloat(style.maxHeight) - vertical;
  const gap = Number.parseFloat(getComputedStyle(viewer).rowGap);
  const measureControls = () =>
    heading.getBoundingClientRect().height +
    gap +
    (footerRef.value
      ? footerRef.value.getBoundingClientRect().height + gap
      : 0);
  const ratio = aspectRatio.value;
  let width = maxWidth;
  let fitted = !ratio;

  for (let pass = 0; ratio && pass < MAX_FIT_PASSES; pass++) {
    viewer.style.setProperty("--media-width", `${width}px`);
    const availableHeight = maxHeight - measureControls();
    if (availableHeight <= 0) {
      break;
    }
    const nextWidth = Math.min(width, availableHeight * ratio);
    if (width - nextWidth < 0.5) {
      fitted = true;
      break;
    }
    width = nextWidth;
  }
  if (!fitted) {
    width = maxWidth;
  }
  viewer.style.setProperty("--media-width", `${width}px`);
  const availableHeight = Math.max(1, maxHeight - measureControls());
  const height = ratio
    ? Math.min(width / ratio, availableHeight)
    : availableHeight;
  viewer.style.setProperty("--media-height", `${height}px`);
  isReady.value = true;
}

useEventListener(
  originalRef,
  [
    "load",
    "loadedmetadata",
    "resize",
  ],
  updateAspectRatio,
);

useEventListener(originalRef, "error", () => {
  stopPlayback();
  failed.value = true;
  aspectRatio.value = undefined;
});

useEventListener("resize", fitMedia);
useResizeObserver(
  [
    viewerRef,
    headingRef,
    footerRef,
  ],
  fitMedia,
);

watch(
  [
    () => props.src,
    () => props.type,
    model,
  ],
  () => {
    isReady.value = false;
    failed.value = false;
    aspectRatio.value = undefined;
  },
);

watch(isReady, async () => {
  await nextTick();
  if (model.value) {
    focusViewer();
  }
});

// A nested confirmation owns focus while this viewer keeps its decoded source.
// Refit after it becomes visible again; hidden dimensions cannot size the panel.
watch(
  () => props.suspended,
  async (suspended) => {
    if (suspended) {
      stopPlayback();
      return;
    }
    await nextTick();
    if (model.value && !props.suspended) {
      fitMedia();
      focusViewer();
    }
  },
);

watch(
  [
    model,
    isDesktop,
    aspectRatio,
    failed,
  ],
  fitMedia,
  {
    flush: "post",
  },
);
</script>

<style scoped>
.media_preview_overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-dialog);
  display: flex;
  align-items: center;
  justify-content: center;

  &.suspended {
    display: none;
  }

  .preview_backdrop {
    position: absolute;
    inset: 0;
    padding: 0;
    cursor: default;
    background-color: color-mix(
      in srgb,
      var(--plt-neutral-text-default) 50%,
      transparent
    );
    border: 0;
  }

  .preview_panel {
    position: relative;
    width: 90dvw;
    max-width: 40rem;
    max-height: 100dvh;
    overflow-y: auto;
    padding: var(--s-8);
    background-color: var(--surface-default);
    border: var(--s-1) solid var(--plt-neutral-border-default);
    border-radius: var(--br-3);
    outline: none;
    visibility: hidden;
    transition: none;

    &.ready {
      visibility: visible;
    }

    /* Keep inherited visibility and geometry out of the global transition. */
    :deep(*) {
      transition-property:
        color, background-color, border-color, outline-color, opacity;
    }

    @media (width >= 80rem) {
      width: fit-content;
      max-width: 90dvw;
      max-height: 90dvh;
    }
  }
}

.media_viewer {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  gap: var(--s-8);
  min-width: 0;
  transition: none;

  .viewer_heading {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--s-8);
    transition: none;
    h2 {
      min-width: 0;
      overflow-wrap: anywhere;
      transition: none;
    }
    .viewer_close {
      flex-shrink: 0;
    }
  }

  .viewer_content {
    min-width: 0;
    transition: none;
  }

  .viewer_footer {
    transition: none;
  }

  .original {
    display: block;
    width: 100%;
    max-height: 70dvh;
    object-fit: contain;
    transition: none;
  }

  @media (width >= 80rem) {
    width: var(--media-width, auto);

    .viewer_content {
      height: var(--media-height, auto);
    }

    .original {
      height: 100%;
      max-height: none;
    }
  }
}
</style>
