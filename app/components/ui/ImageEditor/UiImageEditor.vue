<template>
  <UiDialog
    max-width="var(--s-15)"
    :fullscreen="desktopFullscreen ? true : 'mobile-tablet'"
    :is-loading="busy"
    :model-value="!confirmation"
    :scrollable="false"
    @update:model-value="requestClose"
  >
    <template #header="{ titleId }">
      <h2 :id="titleId">{{ t(isMobile ? "mobile_title" : "title") }}</h2>
    </template>
    <template #default>
      <div
        class="image_editor"
        ref="editorRef"
      >
        <p
          role="status"
          v-if="loading"
        >
          {{ t("loading") }}
        </p>
        <p
          role="alert"
          v-if="error"
        >
          {{ error }}
        </p>

        <UiImageEditorToolbar
          v-if="!isMobile"
          ref="toolbarRef"
          :compact="compactControls"
          :fullscreen="desktopFullscreen"
          :mobile="false"
          :session="session"
          @toggle-fullscreen="toggleFullscreen"
        />
        <UiImageEditorHistory
          class="mobile_history"
          v-if="isMobile"
          :can-redo="canRedo"
          :can-undo="canUndo"
          :disabled="disabled"
          @redo="session.redo"
          @reset="session.restoreOriginal"
          @undo="session.undo"
        />
        <UiImageEditorWorkspace
          :session="session"
          :workspace="workspace"
        />
        <UiImageEditorToolbar
          v-if="isMobile"
          ref="toolbarRef"
          :compact="compactControls"
          :fullscreen="desktopFullscreen"
          :mobile="true"
          :session="session"
          @toggle-fullscreen="toggleFullscreen"
        />
        <UiImageEditorStatus
          v-if="!isMobile"
          :can-redo="canRedo"
          :can-undo="canUndo"
          :disabled="disabled"
          :size="session.exportSize.value"
          :zoom="workspace.displayZoom.value"
          @redo="session.redo"
          @reset="session.restoreOriginal"
          @undo="session.undo"
          @zoom="workspace.setDisplayZoom"
        />
      </div>
    </template>
    <template #actions>
      <UiButton
        :disabled="busy"
        :no-background="true"
        @click="requestClose"
        >{{
          tGlobal("action.cancel")
        }}</UiButton
      >
    </template>
    <template #primary-action>
      <UiButton
        :disabled="loading || !bitmap"
        :icon="{
          icon: 'check',
        }"
        :is-loading="busy"
        @click="apply"
        >{{
          t("apply")
        }}</UiButton
      >
    </template>
  </UiDialog>
  <UiConfirmDialog
    type="danger"
    v-if="confirmation"
    :cancel-label="t('keep')"
    :confirm-label="t('discard')"
    :description="t('discard_description')"
    :model-value="true"
    :title="t('discard_title')"
    @confirm="confirm"
    @update:model-value="confirmation = null"
  />
</template>

<i18n
  lang="json"
  src="./UiImageEditor.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, nextTick, shallowRef, useTemplateRef, watch } from "vue";
import {
  useEventListener,
  useI18n,
  useMediaQuery,
  useResizeObserver,
} from "#imports";

import type { ImageEditorResult } from "~/types/media/imageEditor.js";
import type { UiImageEditorInteraction, UiImageEditorProps } from "./types.js";

import useImageEditorSession from "~/composables/useImageEditorSession.js";
import useImageEditorWorkspace from "~/composables/useImageEditorWorkspace.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiImageEditorHistory from "./UiImageEditorHistory.vue";
import UiImageEditorStatus from "./UiImageEditorStatus.vue";
import UiImageEditorToolbar from "./UiImageEditorToolbar.vue";
import UiImageEditorWorkspace from "./UiImageEditorWorkspace.vue";

const props = defineProps<UiImageEditorProps>();
const emit = defineEmits<{
  apply: [
    result: ImageEditorResult,
  ];
  cancel: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
const { t: tGlobal } = useI18n({
  useScope: "global",
});
let interaction: UiImageEditorInteraction | null = null;
const session = useImageEditorSession(props, {
  translate: t,
  interaction: () => interaction,
  apply: (result) => emit("apply", result),
  cancel: () => emit("cancel"),
});
const workspace = useImageEditorWorkspace(session, t);
interaction = workspace;
const {
  bitmap,
  loading,
  busy,
  error,
  confirmation,
  requestClose,
  confirm,
  apply,
  history,
  draft,
  textDraft,
  angle,
  cropChanged,
} = session;
const disabled = computed(() => loading.value || busy.value || !bitmap.value);
const canUndo = computed(
  () =>
    history.value.cursor > 0 ||
    Boolean(draft.value || textDraft.value || angle.value || cropChanged.value),
);
const canRedo = computed(
  () => history.value.cursor < history.value.operations.length,
);
const editorRef = useTemplateRef<HTMLElement>("editorRef");
const compactControls = shallowRef(false);
const isMobile = useMediaQuery("(width < 48rem)");
const desktopFullscreen = shallowRef(false);
const isDesktop = useMediaQuery("(width >= 80rem)");

/**
 * Toggle the editor surface after ending physical input without accepting edits.
 *
 * @return Whether the desktop editor accepted this fullscreen toggle.
 */
function toggleFullscreen(): boolean {
  if (
    !isDesktop.value ||
    disabled.value ||
    confirmation.value ||
    !session.finishInteraction()
  ) {
    return false;
  }
  desktopFullscreen.value = !desktopFullscreen.value;
  session.action(
    desktopFullscreen.value ? "fullscreen.enter" : "fullscreen.exit",
  );
  return true;
}

/**
 * Handle the physical F key without consuming typing or nested popup input.
 *
 * @description Also accepts body focus left by a project button, but only when
 * this editor is the top active modal and no dropdown owns keyboard input.
 * @param event - Keyboard input in the document owning this editor surface.
 */
function fullscreenKeydown(event: KeyboardEvent) {
  const target = event.target;
  if (
    event.code !== "KeyF" ||
    event.defaultPrevented ||
    event.repeat ||
    event.isComposing ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.shiftKey ||
    !(target instanceof Element) ||
    (target instanceof HTMLElement && target.isContentEditable) ||
    target.closest(
      'input, textarea, select, [role="textbox"], [role="combobox"], [data-context-overlay]',
    )
  ) {
    return;
  }
  const dialog = editorDialog.value;
  if (!dialog) {
    return;
  }
  if (target.closest('[aria-modal="true"]') !== dialog) {
    const owner = dialog.ownerDocument;
    const activeModal = [
      ...owner.querySelectorAll('[aria-modal="true"]:not([inert])'),
    ].at(-1);
    if (
      target !== owner.body ||
      activeModal !== dialog ||
      owner.querySelector("[data-context-overlay]")
    ) {
      return;
    }
  }
  if (toggleFullscreen()) {
    event.preventDefault();
    event.stopPropagation();
  }
}
const editorDialog = computed(
  () => editorRef.value?.closest<HTMLElement>('[role="dialog"]') ?? null,
);
const editorDocument = computed(
  () => editorDialog.value?.ownerDocument ?? null,
);
useEventListener(editorDocument, "keydown", fullscreenKeydown, {
  capture: true,
});
const toolbarRef =
  useTemplateRef<InstanceType<typeof UiImageEditorToolbar>>("toolbarRef");
const controlsLayout = computed(() =>
  isMobile.value ? "mobile" : compactControls.value ? "compact" : "inline",
);
// The toolbar remounts across the mobile breakpoint; its session does not.
watch(controlsLayout, async () => {
  const hadOpenSettings =
    session.toolSettingsOpen.value || session.transformSettingsOpen.value;
  session.toolSettingsOpen.value = false;
  session.transformSettingsOpen.value = false;
  await nextTick();
  // A dropdown may close on resize before the layout watcher sees its state.
  if (hadOpenSettings || document.activeElement === document.body) {
    toolbarRef.value?.focus();
  }
});
/**
 * Keep a usable canvas when the viewport or keyboard leaves little height.
 *
 * @description
 * The observer belongs to this editor instance. Settings keep their models
 * when moved between the inline toolbar and its compact dropdown.
 */
useResizeObserver(editorRef, ([entry]) => {
  if (entry) {
    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );
    compactControls.value = entry.contentRect.height < 32 * rem;
  }
});
</script>

<style scoped>
.image_editor {
  --numeric-input-width: calc(8ch + var(--s-5));
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: var(--s-6);
  min-height: 0;
  min-width: 0;
  > :not(.viewport) {
    flex-shrink: 0;
  }
}
.mobile_history {
  justify-content: center;
}
</style>
