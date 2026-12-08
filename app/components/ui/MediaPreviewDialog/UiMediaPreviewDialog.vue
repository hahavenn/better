<template>
  <DefineSecondaryActions>
    <UiButton
      v-if="canEdit"
      :content-align="isMobile ? 'left' : 'center'"
      :disabled="Boolean(props.isSaving)"
      :icon="{
        icon: 'edit',
      }"
      :is-loading="preparingEdit"
      :no-background="true"
      :no-border="isMobile"
      :wrap-text="isMobile"
      @click="openEditor"
      >{{
        tGlobal("action.edit")
      }}</UiButton
    >
    <UiButton
      v-if="canReplace"
      :content-align="isMobile ? 'left' : 'center'"
      :disabled="preparingEdit || props.isSaving"
      :icon="{
        icon: 'swap_horiz',
      }"
      :no-background="true"
      :no-border="isMobile"
      :wrap-text="isMobile"
      @click="chooseReplacement"
      >{{
        t("replace")
      }}</UiButton
    >
    <slot
      name="footer"
      :changed="dirty"
      :close-actions="closeActions"
      :file="currentFile"
      :in-menu="isMobile"
      :item="active"
      :outputs="outputs"
      :src="activeSrc"
    />
  </DefineSecondaryActions>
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
          suspended,
        }"
        :inert="suspended"
        :style="viewportStyle"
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
          class="preview_panel dialog_surface"
          tabindex="-1"
          ref="panelRef"
          :class="{
            ready: isReady,
            fullscreen: isFullscreen,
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
              <h2 :id="titleId">{{ displayTitle }}</h2>
              <UiDialogCloseButton
                class="viewer_close"
                :disabled="props.isSaving"
                @click="close()"
              />
            </div>
            <UiCustomScroll>
              <div
                class="viewer_content"
                ref="contentRef"
              >
                <p
                  role="status"
                  v-if="failed"
                >
                  {{ t("unavailable") }}
                </p>
                <img
                  class="original"
                  v-else-if="active.type === 'image'"
                  :key="`image:${activeSrc}`"
                  ref="originalRef"
                  :alt="displayTitle"
                  :src="activeSrc"
                >
                <video
                  autoplay
                  class="original"
                  controls
                  playsinline
                  v-else
                  :key="`video:${activeSrc}`"
                  ref="originalRef"
                  :src="activeSrc"
                />
              </div>
            </UiCustomScroll>
            <div
              class="viewer_footer"
              v-if="
                slots.footer ||
                slots['primary-footer'] ||
                slots['footer-status'] ||
                list.length > 1 ||
                canEdit ||
                canReplace ||
                props.saveLabel
              "
              ref="footerRef"
            >
              <UiDialogActions class="preview_actions">
                <div
                  class="preview_navigation"
                  v-if="list.length > 1"
                >
                  <UiButton
                    :aria-label="t('previous')"
                    :disabled="index === 0 || props.isSaving"
                    :icon="{
                      icon: 'chevron_right',
                      rotateTurn: 0.5,
                    }"
                    :no-background="true"
                    :square="true"
                    @click="navigate(-1)"
                  />
                  <span role="status">{{
                    t("position", {
                      current: index + 1,
                      total: list.length,
                    })
                  }}</span>
                  <UiButton
                    :aria-label="t('next')"
                    :disabled="index >= list.length - 1 || props.isSaving"
                    :icon="{
                      icon: 'chevron_right',
                    }"
                    :no-background="true"
                    :square="true"
                    @click="navigate(1)"
                  />
                </div>
                <UiDropdown
                  align="right"
                  class="preview_more"
                  side="top"
                  v-if="isMobile && (canEdit || canReplace || slots.footer)"
                  v-model:open="moreOpen"
                  :match-trigger-width="true"
                  @open-change="onMoreOpen"
                >
                  <template #trigger="{ open, panelId, toggle }">
                    <UiButton
                      ref="moreButtonRef"
                      :aria-controls="open ? panelId : undefined"
                      :aria-expanded="open"
                      :disabled="Boolean(props.isSaving)"
                      :icon="{
                        icon: 'more',
                      }"
                      :is-loading="preparingEdit"
                      :no-background="true"
                      @click="toggle"
                    >
                      {{ t("more") }}
                    </UiButton>
                  </template>
                  <div class="preview_more_actions">
                    <ReuseSecondaryActions />
                  </div>
                </UiDropdown>
                <ReuseSecondaryActions v-else />
                <template #primary>
                  <slot
                    name="primary-footer"
                    v-if="slots['primary-footer']"
                    :changed="dirty"
                    :close-actions="closeActions"
                    :file="currentFile"
                    :in-menu="false"
                    :item="active"
                    :outputs="outputs"
                    :src="activeSrc"
                  />
                  <UiButton
                    v-else-if="props.saveLabel"
                    :disabled="preparingEdit || !(dirty || props.saveUnchanged)"
                    :icon="{
                      icon: 'cloud_upload',
                    }"
                    :is-loading="props.isSaving"
                    @click="save"
                    >{{
                      props.saveLabel
                    }}</UiButton
                  >
                </template>
              </UiDialogActions>

              <slot
                name="footer-status"
                :changed="dirty"
                :close-actions="closeActions"
                :file="currentFile"
                :in-menu="false"
                :item="active"
                :outputs="outputs"
                :src="activeSrc"
              />
              <p
                role="alert"
                v-if="editError"
              >
                {{ t("edit_failed") }}
              </p>
            </div>
          </div>
        </section>
      </div>
    </UiTransitionFade>
  </Teleport>
  <input
    accept="image/*"
    class="a11y_visible"
    tabindex="-1"
    type="file"
    v-if="model"
    ref="replacementRef"
    :aria-label="t('replace')"
    @change="replaceImage"
  >
  <UiImageEditor
    v-if="editorSource && !props.suspended"
    :history="drafts.get(active.id)?.history"
    :name="editorName"
    :on-action="props.onAction"
    :source="editorSource"
    @apply="applyEdit"
    @cancel="editorSource = null"
  />
  <UiConfirmDialog
    type="danger"
    v-if="discardOpen"
    :cancel-label="t('keep')"
    :confirm-label="t('discard')"
    :description="t('discard_description')"
    :model-value="true"
    :title="t('discard_title')"
    @confirm="discardAndClose"
    @update:model-value="discardOpen = false"
  />
</template>

<i18n
  lang="json"
  src="./UiMediaPreviewDialog.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  triggerRef,
  watch,
} from "vue";
import {
  createReusableTemplate,
  nextTick,
  useEventListener,
  useI18n,
  useId,
  useMediaQuery,
  useResizeObserver,
  useSwipe,
  useTemplateRef,
} from "#imports";

import type { ImageEditorResult } from "~/types/media/imageEditor.js";
import type {
  UiMediaPreviewDialogEmits,
  UiMediaPreviewDialogProps,
  UiMediaPreviewDialogSlots,
  UiMediaPreviewDraft,
  UiMediaPreviewItem,
  UiMediaPreviewOutput,
} from "./types.js";

import imageEditor from "~/utils/media/imageEditor/index.js";

import useDialogLayout from "~/composables/useDialogLayout.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDialogActions from "~/components/ui/Dialog/UiDialogActions.vue";
import UiDialogCloseButton from "~/components/ui/Dialog/UiDialogCloseButton.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiImageEditor from "~/components/ui/ImageEditor/UiImageEditor.vue";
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

const props = withDefaults(defineProps<UiMediaPreviewDialogProps>(), {
  src: "",
  title: "",
  type: "image",
  initialIndex: 0,
  fullscreen: "mobile-tablet",
});
const model = defineModel<boolean>({
  required: true,
});
const { isFullscreen, viewportStyle } = useDialogLayout(
  () => props.fullscreen,
  model,
);
const emit = defineEmits<UiMediaPreviewDialogEmits>();
const slots = defineSlots<UiMediaPreviewDialogSlots>();
const { t } = useI18n({
  useScope: "local",
});
const { t: tGlobal } = useI18n({
  useScope: "global",
});
const [DefineSecondaryActions, ReuseSecondaryActions] = createReusableTemplate({
  inheritAttrs: false,
});
const isMobile = useMediaQuery("(width < 48rem)");
const moreOpen = shallowRef(false);
const moreButtonRef =
  useTemplateRef<InstanceType<typeof UiButton>>("moreButtonRef");

/**
 * Dismiss additional actions before a consumer starts its selected operation.
 *
 * @description
 * The current preview and its drafts remain mounted. Restore focus to the
 * trigger if removing the selected control left focus on the document body.
 */
function closeActions() {
  const wasOpen = moreOpen.value;
  moreOpen.value = false;
  if (!wasOpen) {
    return;
  }

  nextTick(() => {
    if (
      model.value &&
      !suspended.value &&
      !moreOpen.value &&
      document.activeElement === document.body
    ) {
      moreButtonRef.value?.focus();
    }
  });
}

/**
 * Report entry into the preview's hidden action panel.
 *
 * @param open - Whether the mobile action dropdown is visible.
 */
function onMoreOpen(open: boolean) {
  if (open) {
    props.onAction?.("more.open");
  }
}

/**
 * Open the native replacement picker directly from the user's activation.
 *
 * @description Closing the menu must not introduce an asynchronous boundary.
 */
function chooseReplacement() {
  if (preparingEdit.value || props.isSaving) {
    return;
  }
  closeActions();
  replacementRef.value?.click();
}

const index = shallowRef(props.initialIndex);
const list = computed(() =>
  props.items?.length
    ? props.items
    : [
        {
          id: "single",
          src: props.src,
          title: props.title,
          type: props.type,
          file: props.file ?? null,
          editable: props.editable,
          replaceable: props.replaceable,
        },
      ],
);
const active = computed<UiMediaPreviewItem>(
  () =>
    list.value[Math.min(index.value, list.value.length - 1)] ??
    list.value[0] ?? {
      id: "empty",
      src: "",
      title: "",
      type: "image" as const,
      file: null,
    },
);
const drafts = shallowRef(new Map<string, UiMediaPreviewDraft>());
const displayTitle = computed(
  () => drafts.value.get(active.value.id)?.file?.name ?? active.value.title,
);
const editorName = computed(() => {
  const source = drafts.value.get(active.value.id)?.source;
  return source instanceof File ? source.name : active.value.title;
});
const activeSrc = computed(
  () => drafts.value.get(active.value.id)?.url ?? active.value.src,
);
const currentFile = computed(
  () => drafts.value.get(active.value.id)?.file ?? active.value.file ?? null,
);
const outputs = computed<UiMediaPreviewOutput[]>(() =>
  list.value.map((item) => ({
    id: item.id,
    file: drafts.value.get(item.id)?.file ?? item.file ?? null,
    changed: Boolean(drafts.value.get(item.id)?.file),
  })),
);
const dirty = computed(() => outputs.value.some((item) => item.changed));
const canEdit = computed(
  () =>
    active.value.type === "image" &&
    Boolean(active.value.editable ?? props.editable),
);
const canReplace = computed(
  () =>
    active.value.type === "image" &&
    Boolean(active.value.replaceable ?? props.replaceable),
);
const editorSource = shallowRef<Blob | null>(null);
const preparingEdit = shallowRef(false);
const editError = shallowRef(false);
const discardOpen = shallowRef(false);
const suspended = computed(() =>
  Boolean(props.suspended || editorSource.value || discardOpen.value),
);
const replacementRef = useTemplateRef<HTMLInputElement>("replacementRef");
let editController: AbortController | null = null;

function navigate(delta: number) {
  if (props.isSaving || preparingEdit.value) {
    return;
  }
  const next = Math.min(
    list.value.length - 1,
    Math.max(0, index.value + delta),
  );
  if (next === index.value) {
    return;
  }
  closeActions();
  stopPlayback();
  editError.value = false;
  index.value = next;
  props.onAction?.("navigate");
}
async function openEditor() {
  if (!canEdit.value || preparingEdit.value || props.isSaving) {
    return;
  }
  closeActions();
  const item = active.value;
  const controller = new AbortController();
  editController?.abort();
  editController = controller;
  preparingEdit.value = true;
  editError.value = false;
  try {
    const existing = drafts.value.get(item.id);
    const source =
      existing?.source ??
      item.file ??
      (await props.loadImage?.(item, controller.signal));
    if (
      controller.signal.aborted ||
      !model.value ||
      active.value.id !== item.id
    ) {
      return;
    }
    if (!source) {
      editError.value = true;
      return;
    }
    if (!existing) {
      drafts.value.set(item.id, {
        source,
        replaced: false,
        file: null,
        history: undefined,
        url: null,
      });
      triggerRef(drafts);
    }
    stopPlayback();
    props.onAction?.("edit.open");
    editorSource.value = source;
  } catch {
    if (!controller.signal.aborted) {
      editError.value = true;
    }
  } finally {
    if (editController === controller) {
      preparingEdit.value = false;
      editController = null;
    }
  }
}
function applyEdit(result: ImageEditorResult) {
  const current = drafts.value.get(active.value.id);
  if (!(current && model.value)) {
    return;
  }
  const restored = result.history.cursor === 0 && !current.replaced;
  const url = restored ? null : URL.createObjectURL(result.file);
  if (current.url) {
    URL.revokeObjectURL(current.url);
  }
  drafts.value.set(active.value.id, {
    ...current,
    file: restored ? null : result.file,
    history: result.history,
    url,
  });
  triggerRef(drafts);
  editorSource.value = null;
}
async function replaceImage(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!(file && canReplace.value) || props.isSaving || preparingEdit.value) {
    return;
  }
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    editError.value = true;
    return;
  }
  const id = active.value.id;
  const controller = new AbortController();
  editController?.abort();
  editController = controller;
  preparingEdit.value = true;
  editError.value = false;
  try {
    const bitmap = await imageEditor.decode(file, controller.signal);
    bitmap.close();
    if (controller.signal.aborted || !model.value || active.value.id !== id) {
      return;
    }
    const current = drafts.value.get(id);
    const url = URL.createObjectURL(file);
    if (current?.url) {
      URL.revokeObjectURL(current.url);
    }
    drafts.value.set(id, {
      source: file,
      replaced: true,
      file,
      history: undefined,
      url,
    });
    triggerRef(drafts);
    props.onAction?.("replace");
  } catch {
    if (!controller.signal.aborted) {
      editError.value = true;
    }
  } finally {
    if (editController === controller) {
      editController = null;
      preparingEdit.value = false;
    }
  }
}
function save() {
  if (
    !(preparingEdit.value || props.isSaving) &&
    (dirty.value || props.saveUnchanged)
  ) {
    props.onAction?.("save");
    emit("save", outputs.value);
  }
}
function releaseEdits() {
  closeActions();
  editController?.abort();
  editController = null;
  preparingEdit.value = false;
  editorSource.value = null;
  discardOpen.value = false;
  for (const draft of drafts.value.values()) {
    if (draft.url) {
      URL.revokeObjectURL(draft.url);
    }
  }
  drafts.value.clear();
  triggerRef(drafts);
  editError.value = false;
}
function discardAndClose() {
  discardOpen.value = false;
  model.value = false;
  emit("cancel");
}
watch(
  [
    isMobile,
    suspended,
    () => props.isSaving,
  ],
  closeActions,
);
watch(
  model,
  (open) => {
    if (open) {
      index.value = props.initialIndex;
    } else {
      releaseEdits();
    }
  },
  {
    flush: "sync",
  },
);
watch(
  [
    () => props.src,
    () => props.file,
  ],
  () => {
    if (!props.items?.length) {
      releaseEdits();
    }
  },
  {
    flush: "sync",
  },
);
watch(
  () => props.items,
  (items, previous) => {
    if (
      items &&
      previous &&
      items.map((item) => `${item.id}:${item.src}`).join("|") !==
        previous.map((item) => `${item.id}:${item.src}`).join("|")
    ) {
      releaseEdits();
    }
    index.value = Math.min(index.value, list.value.length - 1);
  },
);

const panelRef = useTemplateRef<HTMLElement>("panelRef");
const backdropRef = useTemplateRef<HTMLButtonElement>("backdropRef");
const viewerRef = useTemplateRef<HTMLElement>("viewerRef");
const headingRef = useTemplateRef<HTMLElement>("headingRef");
const footerRef = useTemplateRef<HTMLElement>("footerRef");
const contentRef = useTemplateRef<HTMLElement>("contentRef");
const originalRef = useTemplateRef<HTMLImageElement | HTMLVideoElement>(
  "originalRef",
);
useSwipe(originalRef, {
  onSwipeEnd: (_, direction) => {
    if (
      suspended.value ||
      list.value.length < 2 ||
      active.value.type !== "image"
    ) {
      return;
    }
    if (direction === "left" || direction === "right") {
      navigate(direction === "left" ? 1 : -1);
    }
  },
});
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
  if (!model.value || suspended.value || props.isSaving) {
    return;
  }
  stopPlayback();
  if (props.interceptClose) {
    emit("requestClose");
    return;
  }
  if (dirty.value) {
    discardOpen.value = true;
    return;
  }
  model.value = false;
  if (cancelled) {
    emit("cancel");
  }
}

/**
 * Find interactive controls currently visible inside the viewer.
 *
 * @return Focus targets excluding hidden media, disabled and inert controls.
 */
function getFocusableElements(): HTMLElement[] {
  return [
    ...(panelRef.value?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ??
      []),
  ].filter(
    (element) =>
      element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility !== "hidden" &&
      !element.matches(":disabled") &&
      !element.closest("[inert]"),
  );
}

/**
 * Focus the close control, including while a fullscreen viewer is preparing.
 */
function focusViewer() {
  if (suspended.value) {
    return;
  }
  if (isReady.value || isFullscreen.value) {
    getFocusableElements()[0]?.focus();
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
  if (!(model.value && panel) || suspended.value) {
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
  if (
    [
      "ArrowLeft",
      "ArrowRight",
    ].includes(event.key) &&
    list.value.length > 1 &&
    !(event.target instanceof HTMLInputElement) &&
    !(event.target instanceof HTMLVideoElement)
  ) {
    event.preventDefault();
    navigate(event.key === "ArrowLeft" ? -1 : 1);
    return;
  }
  if (event.key !== "Tab") {
    return;
  }
  if (!(isReady.value || isFullscreen.value)) {
    event.preventDefault();
    backdropRef.value?.focus();
    return;
  }

  const elements = getFocusableElements();
  const first = elements[0];
  const last = elements.at(-1);
  if (!(first && last)) {
    event.preventDefault();
    panel.focus();
    return;
  }
  const focused = document.activeElement;
  if (
    event.shiftKey &&
    (focused === first || focused === panel || !panel.contains(focused))
  ) {
    event.preventDefault();
    last.focus();
    return;
  }
  if (
    !event.shiftKey &&
    (focused === last || focused === panel || !panel.contains(focused))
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
  releaseEdits();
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
  if (suspended.value) {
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
  if (isFullscreen.value || !isDesktop.value || failed.value) {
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
  const imageHeight =
    originalRef.value instanceof HTMLImageElement
      ? originalRef.value.naturalHeight
      : availableHeight;
  const height = ratio
    ? Math.min(width / ratio, availableHeight, imageHeight)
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

watch(originalRef, async (media) => {
  await nextTick();
  if (
    (media instanceof HTMLImageElement &&
      media.complete &&
      media.naturalWidth > 0) ||
    (media instanceof HTMLVideoElement &&
      media.readyState >= HTMLMediaElement.HAVE_METADATA)
  ) {
    updateAspectRatio();
  }
});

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
    contentRef,
  ],
  fitMedia,
);

watch(
  [
    activeSrc,
    () => active.value.type,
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
watch(suspended, async (hidden) => {
  if (hidden) {
    stopPlayback();
    return;
  }
  await nextTick();
  if (model.value && !suspended.value) {
    fitMedia();
    focusViewer();
  }
});

watch(
  [
    model,
    isDesktop,
    isFullscreen,
    viewportStyle,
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
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    transition: none;
  }

  .viewer_footer {
    transition: none;
    display: grid;
    gap: var(--s-4);
    .preview_actions {
      .preview_more {
        min-width: min(100%, var(--s-21));
      }

      .preview_more_actions {
        display: flex;
        flex-direction: column;
        gap: var(--s-4);

        > :deep(.ui_button_base) {
          width: 100%;
        }
      }

      .preview_navigation {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--s-4);
      }
    }
  }

  .original {
    display: block;
    width: 100%;
    max-height: 70dvh;
    object-fit: contain;
    transition: none;
  }

  img.original {
    width: auto;
    max-width: 100%;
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

    img.original {
      height: auto;
      max-height: 100%;
    }
  }
}

.media_preview_overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-dialog);
  transition-property: opacity;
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
    width: min(90dvw, var(--dialog-viewport-width, 100dvw));
    max-width: min(90dvw, var(--dialog-viewport-width, 100dvw));
    max-height: var(--dialog-viewport-height, 100dvh);
    overflow-y: auto;
    padding: var(--s-8);
    background-color: var(--ui-container-bg);
    border: var(--s-1) solid var(--plt-neutral-border-default);
    border-radius: var(--br-3);
    outline: none;
    visibility: hidden;
    transition: none;

    &.ready {
      visibility: visible;
    }

    &.fullscreen {
      display: flex;
      overflow: hidden;
      visibility: visible;

      .media_viewer {
        flex: 1 1 auto;
        min-height: 0;
        width: 100%;
      }

      .viewer_heading,
      .viewer_footer {
        flex-shrink: 0;
      }

      .viewer_content {
        flex: 1 1 auto;
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        visibility: hidden;
      }

      &.ready .viewer_content {
        visibility: visible;
      }

      .original {
        max-width: 100%;
        max-height: 100%;
      }

      video.original {
        height: 100%;
      }
    }

    /* Keep inherited visibility and geometry out of the global transition. */
    :deep(*) {
      transition-property:
        color, background-color, border-color, outline-color, opacity;
    }

    @media (width >= 80rem) {
      width: fit-content;
      max-width: min(90dvw, var(--dialog-viewport-width, 100dvw));
      max-height: min(90dvh, var(--dialog-viewport-height, 100dvh));
    }
  }
}
</style>

<style
  scoped
  src="../Dialog/fullscreen.css"
></style>
