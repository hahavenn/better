<template>
  <div>
    <UiSubsections>
      <section class="section">
        <h2>{{ t("title") }}</h2>
        <UiAlert
          type="error"
          v-if="failed"
          >{{
            t("failed")
          }}</UiAlert
        >
        <UiAlert
          v-if="notice"
          :type="partial ? 'warning' : 'success'"
          >{{
            notice
          }}</UiAlert
        >
        <template v-if="data">
          <div class="row">
            <UiButton
              v-for="option in categories"
              :key="option"
              :aria-pressed="category === option"
              :is-active="category === option"
              :no-background="category !== option"
              @click="selectCategory(option)"
              >{{
                t(option)
              }}</UiButton
            >
          </div>
          <div class="filters date_filters">
            <DatePicker
              :key="`from-${dateResetKey}`"
              :label="t('from')"
              :max="toDate ?? undefined"
              :model-value="fromDate"
              :range-anchor="isToValid ? toDate : null"
              @input-state="isFromValid = $event.valid"
              @update:model-value="selectDate('from', $event)"
            />
            <DatePicker
              :key="`to-${dateResetKey}`"
              :label="t('to')"
              :min="fromDate ?? undefined"
              :model-value="toDate"
              :range-anchor="isFromValid ? fromDate : null"
              @input-state="isToValid = $event.valid"
              @update:model-value="selectDate('to', $event)"
            />
            <UiButton
              data-action-log="admin.logs.resetDates"
              @click="resetDates"
              >{{
                t("reset")
              }}</UiButton
            >
          </div>
          <div
            class="row"
            v-if="files.length > 0"
          >
            <strong>{{
              t("count", {
                count: files.length,
              })
            }}</strong>
            <span>{{ formatSize(total, locale) }}</span>
            <span
              >{{ t("oldest") }}
              <DateTimeDisplay
                kind="date"
                :value="oldest"
              /></span
            >
            <UiButton
              class="clear_logs"
              data-action-log="admin.logs.clearGroup.open"
              palette="red"
              v-if="!(fromDate || toDate)"
              :use-thematic-palette="false"
              @click="prepareClear(null)"
              >{{
                t(category === "all" ? "clearAll" : "clearCategory")
              }}</UiButton
            >
          </div>
          <p class="text_small">{{ t("policy") }}</p>
          <p
            role="status"
            v-if="files.length === 0 && isRangeValid"
          >
            {{ t("empty") }}
          </p>
          <div v-else>
            <div
              class="entry row"
              v-for="file in files"
              :key="file.category + file.name"
            >
              <UiButton
                data-action-log="admin.logs.open"
                no-background
                no-border
                @click="openViewer(file)"
                >{{ t(file.category) }} · {{ file.name }}</UiButton
              >
              <div class="row file_actions">
                <DateTimeDisplay :value="file.modifiedAt" />
                <span>{{ formatSize(file.size, locale) }}</span>
                <a
                  data-action-log="admin.logs.download"
                  download
                  :aria-label="`${t('download')} ${t(file.category)} ${file.name}`"
                  :href="downloadUrl(file)"
                  >{{
                    t("download")
                  }}</a
                >
                <UiButton
                  data-action-log="admin.logs.clear.open"
                  no-background
                  no-border
                  palette="red"
                  square
                  :aria-label="`${t('clear')} ${t(file.category)} ${file.name}`"
                  :icon="{
                    icon: 'delete',
                    fixedState: true,
                    palette: 'red',
                    state: 'active',
                  }"
                  :title="t('clear')"
                  :use-thematic-palette="false"
                  @click="prepareClear(file)"
                />
              </div>
            </div>
          </div>
        </template>
      </section>
    </UiSubsections>
    <UiDialog
      close-action-log="admin.logs.close"
      fullscreen="mobile"
      max-width="60rem"
      :model-value="selected !== null"
      @update:model-value="closeViewer"
    >
      <template #header="{ titleId }">
        <h2
          v-if="selected"
          :id="titleId"
        >
          {{ t(selected.category) }} · {{ selected.name }}
        </h2>
      </template>
      <section
        class="section"
        v-if="selected"
      >
        <div class="row">
          <span>{{ formatSize(selected.size, locale) }}</span>
          <a
            data-action-log="admin.logs.download"
            download
            :href="downloadUrl(selected)"
            >{{
              t("download")
            }}</a
          >
          <UiButton
            data-action-log="admin.logs.clear.open"
            no-background
            no-border
            palette="red"
            square
            :aria-label="t('clear')"
            :icon="{
              icon: 'delete',
              fixedState: true,
              palette: 'red',
              state: 'active',
            }"
            :title="t('clear')"
            :use-thematic-palette="false"
            @click="prepareClear(selected)"
          />
        </div>
        <p
          role="status"
          v-if="entries?.items.length === 0"
        >
          {{ t("empty") }}
        </p>
        <div v-if="entries">
          <details
            class="entry"
            v-for="(item, index) in entries.items"
            :key="index"
          >
            <summary data-action-log="admin.logs.details">
              <strong v-if="item.time"
                ><DateTimeDisplay :value="item.time" /> ·
              </strong>{{ item.message }}
            </summary>
            <pre>{{ item.details }}</pre>
          </details>
        </div>
        <UiAlert
          type="error"
          v-if="readFailed"
          >{{
            t("failed")
          }}</UiAlert
        >
        <p
          role="status"
          v-if="pending"
        >
          {{ t("loading") }}
        </p>
      </section>
    </UiDialog>
    <CurrentPasswordConfirmDialog
      clear-on-confirm
      confirm-action-log="admin.logs.clear"
      danger
      v-model="confirming"
      :confirm-label="t('erase')"
      :description="confirmation"
      :error="passwordError"
      :is-loading="saving"
      :title="
        t(
          target.file
            ? 'clear'
            : target.category
              ? 'clearCategory'
              : 'clearAll',
        )
      "
      @change="passwordError = null"
      @confirmed="clearLogs"
    />
  </div>
</template>
<i18n
  lang="json"
  src="./logs.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import { computed, shallowRef, useI18n } from "#imports";

import type {
  ClearLogsResponse,
  LogEntriesResponse,
  LogFile,
  LogsResponse,
} from "~~/shared/apiResponses/admin/diagnostics.js";
import type { LogCategory } from "~~/shared/types/admin.js";

import { ADMIN_ENDPOINTS, LOG_CATEGORIES } from "~~/shared/constants/admin.js";

import formatSize from "~/utils/files/formatSize.js";

import useAdminPage from "~/composables/useAdminPage.js";

import DatePicker from "~/components/shared/DatePicker/DatePicker.vue";
import DateTimeDisplay from "~/components/shared/DateTimeDisplay/DateTimeDisplay.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";
import CurrentPasswordConfirmDialog from "~/components/user/CurrentPasswordConfirmDialog.vue";

const { t, locale } = useI18n({
  useScope: "local",
});
const dateResetKey = shallowRef(0);
const fromDate = shallowRef<string | null>(null);
const toDate = shallowRef<string | null>(null);
const isFromValid = shallowRef(true);
const isToValid = shallowRef(true);
const isRangeValid = computed(() => isFromValid.value && isToValid.value);

const categories = [
  "all",
  ...LOG_CATEGORIES,
] as const;
const category = shallowRef<LogCategory | "all">("all");
const { data, failed, refresh, request, signal } = useAdminPage<LogsResponse>(
  ADMIN_ENDPOINTS.logs,
);
const files = computed(() => {
  if (!(isRangeValid.value && data.value)) {
    return [];
  }

  // Compare UTC filename dates so every rotated part of either day is included.
  return data.value.files.filter((file) => {
    const day = file.name.slice(0, 10);
    return (
      (category.value === "all" || category.value === file.category) &&
      (!fromDate.value || day >= fromDate.value) &&
      (!toDate.value || day <= toDate.value)
    );
  });
});
const total = computed(() =>
  files.value.reduce((sum, item) => sum + item.size, 0),
);
const oldest = computed(
  () => files.value.map((file) => file.name.slice(0, 10)).sort()[0] ?? null,
);
const selected = shallowRef<LogFile | null>(null);
const entries = shallowRef<LogEntriesResponse | null>(null);
const pending = shallowRef(false);
const readFailed = shallowRef(false);
let viewer: AbortController | null = null;

const confirming = shallowRef(false);
const target = shallowRef<{
  category: LogCategory | null;
  file: string | null;
}>({
  category: null,
  file: null,
});
const confirmation = computed(() => {
  const scope = target.value;
  if (!scope.category) {
    return t("confirmAll");
  }
  return scope.file
    ? t("confirm", {
        file: `${scope.category}/${scope.file}`,
      })
    : t("confirmCategory", {
        category: t(scope.category),
      });
});
const saving = shallowRef(false);
const passwordError = shallowRef<string | null>(null);
const notice = shallowRef("");
const partial = shallowRef(false);

/**
 * Clear both date filters while preserving the current category.
 *
 * @description
 * Remount the pickers to discard incomplete input even when the accepted
 * value is already null. Keep the reset button mounted to preserve focus.
 */
function resetDates() {
  fromDate.value = null;
  toDate.value = null;
  dateResetKey.value += 1;
}

/**
 * Apply only accepted calendar values and keep dates out of action logs.
 *
 * @param boundary - Inclusive endpoint being edited
 * @param day - UTC filename date or null to remove this bound
 */
function selectDate(boundary: "from" | "to", day: string | null) {
  const date = boundary === "from" ? fromDate : toDate;
  if (date.value === day) {
    return;
  }
  globalThis.betterActionLogger?.add("admin.logs.date");
  date.value = day;
}

/**
 * Filter the local inventory without reading any file contents.
 *
 * @param option - Selected directory or all directories
 */
function selectCategory(option: LogCategory | "all") {
  if (category.value === option) {
    return;
  }
  globalThis.betterActionLogger?.add("admin.logs.category");
  category.value = option;
}

/**
 * Bind the browser download to the same directory and name as the viewer.
 *
 * @param file - Selected inventory row
 * @return Authenticated download URL
 */
function downloadUrl(file: LogFile) {
  const query = new URLSearchParams({
    category: file.category,
    file: file.name,
  });
  return `${ADMIN_ENDPOINTS.download}?${query.toString()}`;
}

/**
 * Load the complete snapshot once for the lifetime of the dialog.
 *
 * @param file - Inventory item to open
 * @return Completion after publishing or discarding the selected file
 */
async function openViewer(file: LogFile) {
  if (selected.value) {
    return;
  }
  viewer = new AbortController();
  selected.value = file;
  const lifetime = AbortSignal.any([
    signal,
    viewer.signal,
  ]);
  readFailed.value = false;
  pending.value = true;
  try {
    const result = await request<LogEntriesResponse>(
      ADMIN_ENDPOINTS.entries,
      {
        query: {
          category: file.category,
          file: file.name,
        },
        timeout: 20_000,
        signal: lifetime,
      },
      {
        onError: "silent",
      },
    );
    if (lifetime.aborted) {
      return;
    }
    if (!result.ok) {
      readFailed.value = !result.error.cancelled && result.error.code !== 401;
      return;
    }
    entries.value = result.data;
  } finally {
    if (!lifetime.aborted) {
      pending.value = false;
    }
  }
}

/**
 * Cancel the request and release all records when the viewer closes.
 */
function closeViewer() {
  viewer?.abort();
  viewer = null;
  selected.value = null;
  entries.value = null;
  pending.value = false;
  readFailed.value = false;
}

/**
 * Capture the exact deletion scope shown in the password prompt.
 *
 * @param file - Selected row or null for the entire active category
 */
function prepareClear(file: LogFile | null) {
  target.value = {
    category:
      file?.category ?? (category.value === "all" ? null : category.value),
    file: file?.name ?? null,
  };
  closeViewer();
  passwordError.value = null;
  confirming.value = true;
}

/**
 * Clear only the selection displayed in the password prompt.
 *
 * @param password - Current administrator password
 * @return Completion after reporting the result and refreshing on success
 */
async function clearLogs(password: string) {
  if (saving.value || !confirming.value) {
    return;
  }
  saving.value = true;
  try {
    const result = await request<ClearLogsResponse>(
      ADMIN_ENDPOINTS.logs,
      {
        method: "DELETE",
        signal,
        timeout: 20_000,
        body: {
          ...target.value,
          password,
        },
      },
      {
        onError: "silent",
      },
    );
    if (!result.ok) {
      if (!result.error.cancelled && result.error.code !== 401) {
        passwordError.value = t(
          result.error.code === 403 ? "password" : "failed",
        );
      }
      return;
    }
    confirming.value = false;
    partial.value = result.data.failed > 0;
    notice.value = t(partial.value ? "partial" : "cleared", result.data);
    await refresh();
  } finally {
    saving.value = false;
  }
}
</script>
<style
  scoped
  src="../../components/admin/diagnostics.css"
></style>
<style scoped>
.section .filters.date_filters {
  align-items: start;
  @media (width >= 48rem) {
    grid-template-columns: repeat(2, minmax(0, 1fr)) max-content;

    & > button {
      margin-top: calc(1lh + var(--s-3));
    }
  }
}
.clear_logs,
.file_actions {
  margin-inline-start: auto;
}
.file_actions {
  justify-content: flex-end;
}
</style>
