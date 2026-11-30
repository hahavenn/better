<template>
  <Teleport to="body">
    <aside
      class="uploads_panel"
      v-if="uploads.tasks.length > 0"
      ref="panelRef"
      :aria-label="t('title')"
    >
      <UiButton
        data-action-log="uploads.panel.open"
        v-if="!uploads.isOpen"
        :icon="{
          icon: 'cloud_upload',
        }"
        @click="uploads.isOpen = true"
        >{{
          t("summary", {
            count: uploads.pendingCount,
          })
        }}</UiButton
      >
      <template v-else>
        <header>
          <strong>{{
            t("summary", {
              count: uploads.pendingCount,
            })
          }}</strong>
          <div class="panel_actions">
            <UiButton
              data-action-log="uploads.panel.collapse"
              :aria-label="t('collapse')"
              :icon="{
                icon: 'collapse',
              }"
              :no-background="true"
              :no-border="true"
              :square="true"
              :title="t('collapse')"
              @click="uploads.isOpen = false"
            />
            <UiButton
              data-action-log="uploads.completed.clear"
              palette="red"
              :aria-label="t('clear')"
              :disabled="
                !uploads.tasks.some((task) => task.status === 'complete')
              "
              :icon="{
                icon: 'close',
                fixedState: true,
                palette: 'red',
                state: 'active',
              }"
              :no-background="true"
              :no-border="true"
              :square="true"
              :title="t('clear')"
              :use-thematic-palette="false"
              @click="uploads.clearCompleted"
            />
          </div>
        </header>
        <UiDivider
          class="header_divider"
          :thickness="'--s-1'"
        />
        <UiCustomScroll>
          <ul>
            <li
              v-for="(task, index) in uploads.tasks"
              :key="task.id"
            >
              <UiDivider
                class="file_divider"
                thickness="--s-1"
                v-if="index > 0"
              />
              <div class="file_content">
                <div class="file_header">
                  <strong
                    class="file_heading"
                    :title="task.name"
                    >{{
                      task.name
                    }}</strong
                  >
                  <UiButton
                    data-action-log="upload.destination.open"
                    v-if="uploads.canOpenDestination(task.id)"
                    :aria-label="
                      t('go', {
                        name: task.name,
                      })
                    "
                    :disabled="
                      navigatingId !== null && navigatingId !== task.id
                    "
                    :icon="{
                      icon: 'arrow_back',
                      rotateTurn: 0.5,
                    }"
                    :is-loading="navigatingId === task.id"
                    :no-background="true"
                    :no-border="true"
                    :square="true"
                    :title="
                      t('go', {
                        name: task.name,
                      })
                    "
                    @click="go(task)"
                  />
                </div>
                <p
                  class="text_small"
                  role="status"
                >
                  {{ $t(`uploads.statuses.${task.status}`) }}
                </p>
                <div class="progress_row">
                  <div class="progress_content">
                    <ProgressBar
                      class="file_progress"
                      :animated="
                        [
                          'uploading',
                          'paused',
                          'waiting',
                          'reselect',
                        ].includes(task.status)
                      "
                      :aria="{
                        label: task.name,
                      }"
                      :completed="
                        task.status === 'complete'
                          ? Math.max(1, task.size)
                          : task.bytes
                      "
                      :gradient="
                        [
                          'paused',
                          'waiting',
                          'reselect',
                        ].includes(task.status)
                          ? 'neutral'
                          : task.gradientType
                      "
                      :segmented="false"
                      :total="Math.max(1, task.size)"
                    />
                    <span class="text_small">{{
                      t("progress", {
                        percentage: formatPercentage(task),
                        sent: formatBytes(task.bytes),
                        total: formatBytes(task.size),
                      })
                    }}</span>
                  </div>
                  <div class="progress_controls">
                    <UiButton
                      v-if="pausable(task)"
                      :aria-label="t('pause')"
                      :icon="{
                        icon: 'pause',
                      }"
                      :no-background="true"
                      :no-border="true"
                      :square="true"
                      @click="uploads.pause(task.id)"
                    />
                    <UiButton
                      v-if="resumable(task) && uploads.hasFile(task.id)"
                      :aria-label="t('resume')"
                      :disabled="resuming.has(task.id)"
                      :icon="{
                        icon: 'play_arrow',
                      }"
                      :no-background="true"
                      :no-border="true"
                      :square="true"
                      @click="resumeTask(task.id)"
                    />
                    <UiButton
                      palette="red"
                      v-if="
                        ![
                          'complete',
                          'finalizing',
                          'reserving',
                        ].includes(task.status)
                      "
                      :aria-label="t('cancel')"
                      :icon="{
                        icon: 'close',
                        fixedState: true,
                        palette: 'red',
                        state: 'active',
                      }"
                      :no-background="true"
                      :no-border="true"
                      :square="true"
                      :use-thematic-palette="false"
                      @click="cancelId = task.id"
                    />
                  </div>
                </div>
                <p
                  class="upload_error text_small"
                  role="alert"
                  v-if="task.error"
                >
                  {{ $t(`uploads.errors.${task.error}`) }}
                </p>
                <div
                  class="file_actions"
                  v-if="resumable(task) && !uploads.hasFile(task.id)"
                >
                  <UiButton
                    class="file_reselect"
                    :icon="{
                      icon: 'attach_file',
                    }"
                    :no-background="true"
                    @click="choose(task.id)"
                    >{{
                      t("choose")
                    }}</UiButton
                  >
                </div>
              </div>
            </li>
          </ul>
        </UiCustomScroll>
      </template>
      <input
        class="a11y_visible"
        tabindex="-1"
        type="file"
        ref="reselectRef"
        :aria-label="t('choose')"
        @change="reselect"
      >
    </aside>
    <UiConfirmDialog
      type="danger"
      v-model="isCancelOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="t('cancel')"
      :description="t('cancel_description')"
      :is-loading="isCancelling"
      :title="t('cancel_title')"
      @confirm="cancelSelected"
    />
  </Teleport>
</template>

<i18n
  lang="json"
  src="./UploadsPanel.locales.json"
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
  watchEffect,
} from "vue";
import {
  useElementSize,
  useEventListener,
  useI18n,
  useIntervalFn,
  useTemplateRef,
} from "#imports";

import type { UploadTask } from "~/types/uploads.js";

import formatSize from "~/utils/files/formatSize.js";

import useUploadsStore from "~/stores/uploads/index.js";

import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";

const { t, locale } = useI18n({
  useScope: "local",
});
const uploads = useUploadsStore();
const panelRef = useTemplateRef<HTMLElement>("panelRef");
const reselectRef = useTemplateRef<HTMLInputElement>("reselectRef");
const { height } = useElementSize(panelRef, undefined, {
  box: "border-box",
});
const navigatingId = shallowRef<string | null>(null);
const selectedId = shallowRef<string | null>(null);
const cancelId = shallowRef<string | null>(null);
const isCancelling = shallowRef(false);
const resuming = shallowRef(new Set<string>());
const isCancelOpen = computed({
  get: () => cancelId.value !== null,
  set: (open: boolean) => {
    if (!open) {
      cancelId.value = null;
    }
  },
});
const pausable = (task: UploadTask) =>
  [
    "queued",
    "preparing",
    "uploading",
    "waiting",
  ].includes(task.status);
const resumable = (task: UploadTask) =>
  [
    "paused",
    "error",
    "reselect",
    "waiting",
  ].includes(task.status);

function formatBytes(bytes: number) {
  return formatSize(bytes, locale.value);
}

/**
 * Format upload progress with two decimals and a locale-independent dot.
 *
 * @param task - Upload whose byte ratio matches the displayed progress bar
 * @return Percentage between 0.00 and 100.00, without the percent sign
 */
function formatPercentage(task: UploadTask) {
  const total = Math.max(1, task.size);
  const completed = task.status === "complete" ? total : task.bytes;
  const percentage = Math.min(100, Math.max(0, (completed / total) * 100));

  return percentage.toFixed(2);
}

function choose(id: string) {
  selectedId.value = id;
  reselectRef.value?.click();
}
async function resumeTask(id: string, file?: File) {
  if (resuming.value.has(id)) {
    return;
  }
  resuming.value = new Set([
    ...resuming.value,
    id,
  ]);
  try {
    await uploads.resume(id, file);
  } finally {
    resuming.value = new Set(
      [
        ...resuming.value,
      ].filter((value) => value !== id),
    );
  }
}
function reselect(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file && selectedId.value) {
    resumeTask(selectedId.value, file);
  }
  selectedId.value = null;
  input.value = "";
}
async function cancelSelected() {
  const id = cancelId.value;
  if (!id || isCancelling.value) {
    return;
  }
  isCancelling.value = true;
  try {
    await uploads.cancel(id);
    if (!uploads.tasks.some((task) => task.id === id)) {
      cancelId.value = null;
    }
  } finally {
    isCancelling.value = false;
  }
}
async function go(task: UploadTask) {
  if (navigatingId.value !== null) {
    return;
  }
  navigatingId.value = task.id;
  try {
    await uploads.openDestination(task.id);
  } finally {
    navigatingId.value = null;
  }
}
onMounted(() => {
  uploads.restore();
});
useEventListener("online", uploads.resumeWaiting);
useEventListener("offline", uploads.offline);
useIntervalFn(() => {
  uploads.restore();
  uploads.resumeWaiting();
}, 10_000);
watchEffect(() => {
  document.documentElement.style.setProperty(
    "--uploads-panel-height",
    height.value > 0 ? `calc(${height.value}px + var(--s-6))` : "0px",
  );
});
onBeforeUnmount(() => {
  document.documentElement.style.removeProperty("--uploads-panel-height");
});
</script>

<style scoped>
.uploads_panel {
  position: fixed;
  right: var(--s-6);
  bottom: var(--s-6);
  z-index: var(--z-header);
  display: flex;
  flex-direction: column;
  gap: var(--s-5);
  width: calc(var(--s-18) + var(--s-17));
  max-width: calc(100dvw - var(--s-12));
  max-height: 70dvh;
  padding: var(--s-6);
  color: var(--plt-neutral-text-default);
  background: var(--surface-default);
  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-3);
  box-shadow: var(--shadow-1);
  header,
  .panel_actions,
  .file_header,
  .progress_row {
    display: flex;
    align-items: center;
    gap: var(--s-5);
  }
  header {
    justify-content: space-between;
  }
  .header_divider {
    width: calc(100% + (var(--s-6) + var(--s-1)) * 2);
    margin-inline: calc((var(--s-6) + var(--s-1)) * -1);
  }
  .panel_actions {
    flex-shrink: 0;
  }
  .progress_row {
    --progress-control-size: var(--s-13);

    align-items: flex-start;
    gap: var(--s-3);

    .progress_content {
      display: flex;
      flex: 1;
      flex-direction: column;
      gap: var(--s-3);
      min-width: 0;

      &:has(+ .progress_controls:not(:empty)) {
        padding-top: calc((var(--progress-control-size) - var(--s-7)) / 2);
      }
    }

    .progress_controls {
      display: flex;
      gap: var(--s-3);
    }

    @media (width >= 48rem) {
      --progress-control-size: var(--s-16);
    }
  }
  ul {
    min-height: 0;
    overflow-y: auto;
  }
  .file_content {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
  }
  .file_divider {
    margin-block: var(--s-6);
  }
  .file_heading {
    flex: 1;
    min-width: 0;
    display: -webkit-box;
    overflow: hidden;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }
  .file_reselect {
    min-width: 0;
    height: auto;
    padding-block: var(--s-5);
    white-space: normal;
  }
  .file_reselect :deep(.content) {
    min-width: 0;
    width: 100%;
  }
  .upload_error {
    color: var(--status-error);
  }
  @media (width < 48rem) {
    left: var(--s-6);
    width: auto;
    max-width: none;
  }
}
</style>
