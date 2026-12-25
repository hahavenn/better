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
          :type="warning ? 'warning' : 'success'"
          >{{
            notice
          }}</UiAlert
        >
        <UiCheckbox
          data-action-log="admin.reports.toggleFeedback"
          fit-content
          v-if="logger.siteEnabled !== null"
          :disabled="savingSettings || logger.settingsFailed"
          :label="t('showFeedback')"
          :model-value="logger.siteEnabled"
          @update:model-value="saveSettings"
        />
        <p class="text_small">{{ t("feedbackHint") }}</p>
        <UiAlert
          type="info"
          v-if="
            logger.siteEnabled !== null && logger.enabled !== logger.siteEnabled
          "
          >{{
            t("localOverride")
          }}</UiAlert
        >
        <UiAlert
          type="error"
          v-if="logger.settingsFailed || settingsError"
          >{{
            t("settingsError")
          }}</UiAlert
        >
        <div class="filters">
          <UiSelect
            label-visible
            listbox-fixed
            :label="t('type')"
            :model-value="types.find((item) => item.id === type) ?? null"
            :options="types"
            @update:model-value="
              if ($event) {
                filter('type', $event.id);
              }
            "
          />
          <UiSelect
            label-visible
            listbox-fixed
            :label="t('status')"
            :model-value="statuses.find((item) => item.id === status) ?? null"
            :options="statuses"
            @update:model-value="
              if ($event) {
                filter('status', $event.id);
              }
            "
          />
        </div>
      </section>
      <section
        class="section"
        v-if="data"
      >
        <p
          role="status"
          v-if="data.items.length === 0"
        >
          {{ t("empty") }}
        </p>
        <article
          class="entry"
          v-for="item in data.items"
          :key="item.id"
        >
          <div class="row">
            <UiTag
              high-contrast-on-dark
              :label="t(item.type)"
              :palette="TYPE_PALETTES[item.type]"
            />
            <UiTag
              high-contrast-on-dark
              :label="t(item.status)"
              :palette="STATUS_PALETTES[item.status]"
            />
            <time :datetime="item.createdAt">{{
              formatDate(item.createdAt)
            }}</time>
            <UiButton
              class="open_report"
              data-action-log="admin.report.open"
              @click="inspect(item.id)"
              >{{
                t("open")
              }}</UiButton
            >
          </div>
          <p class="message">
            {{
              item.description.length > 240
                ? `${item.description.slice(0, 240)}…`
                : item.description
            }}
          </p>
        </article>
        <div
          class="row"
          v-if="page > 1 || data.hasMore"
        >
          <UiButton
            data-action-log="admin.reports.previous"
            :disabled="page === 1"
            @click="refresh(page - 1)"
            >{{
              t("previous")
            }}</UiButton
          >
          <span aria-live="polite">{{ page }}</span>
          <UiButton
            data-action-log="admin.reports.next"
            :disabled="!data.hasMore"
            @click="refresh(page + 1)"
            >{{
              t("next")
            }}</UiButton
          >
        </div>
      </section>
    </UiSubsections>
    <UiDialog
      fullscreen="mobile"
      v-model="opened"
      :is-loading="saving"
      @update:model-value="closeDetails"
    >
      <template #header="{ titleId }"
        ><h2 :id="titleId">
          {{ t("details") }}
        </h2></template
      >
      <section
        class="section"
        v-if="detail"
      >
        <div class="row">
          <UiTag
            high-contrast-on-dark
            :label="t(detail.type)"
            :palette="TYPE_PALETTES[detail.type]"
          />
          <UiTag
            high-contrast-on-dark
            :label="t(detail.status)"
            :palette="STATUS_PALETTES[detail.status]"
          />
          <time :datetime="detail.createdAt">{{
            formatDate(detail.createdAt)
          }}</time>
        </div>
        <p class="message">{{ detail.description }}</p>
        <UiSelect
          label-visible
          listbox-fixed
          :disabled="saving"
          :label="t('status')"
          :model-value="
            states.find((item) => item.id === detail?.status) ?? null
          "
          :options="states"
          @update:model-value="
            if ($event) {
              changeStatus($event.id);
            }
          "
        />
        <p>{{ t("route") }} · {{ detail.route }}</p>
        <p>
          {{ t("screen") }} · {{ detail.screenWidth }} ×
          {{ detail.screenHeight }} · DPR {{ detail.devicePixelRatio }}
        </p>
        <template v-if="detail.attachments.length">
          <h3>{{ t("attachments") }}</h3>
          <div
            v-for="file in detail.attachments"
            :key="file.id"
          >
            <p>{{ file.name }} ({{ formatSize(file.size, locale) }})</p>
            <div class="row">
              <a
                data-action-log="admin.report.preview"
                rel="noopener noreferrer"
                target="_blank"
                v-if="SAFE_INLINE_MIME.test(file.mime)"
                :href="`${attachmentUrl(detail.id, file.id)}&preview=1`"
                >{{
                  t("preview")
                }}</a
              >
              <a
                data-action-log="admin.report.download"
                download
                :href="attachmentUrl(detail.id, file.id)"
                >{{
                  t("download")
                }}</a
              >
            </div>
          </div>
        </template>
        <h3>{{ t("actions") }} ({{ detail.actions.length }})</h3>
        <details
          v-for="(action, index) in detail.actions"
          :key="index"
        >
          <summary>
            {{ formatDate(action.createdAt) }} · {{ action.target }}
          </summary>
          <pre>{{JSON.stringify(action,null,2)}}</pre>
        </details>
      </section>
      <template #actions>
        <UiButton
          data-action-log="admin.report.delete.open"
          palette="red"
          :disabled="saving"
          :use-thematic-palette="false"
          @click="startDelete"
          >{{
            t("remove")
          }}</UiButton
        >
      </template>
    </UiDialog>
    <CurrentPasswordConfirmDialog
      clear-on-confirm
      confirm-action-log="admin.report.delete"
      danger
      v-model="confirming"
      :confirm-label="t('remove')"
      :description="t('confirm')"
      :error="passwordError"
      :is-loading="saving"
      :title="t('remove')"
      @change="passwordError = null"
      @confirmed="removeReport"
    />
  </div>
</template>
<i18n
  lang="json"
  src="./reports.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import { computed, shallowRef, useI18n, watch } from "#imports";

import type { AutoGeneratedPalettes } from "~/types/color/autoGeneratedPalettes.js";
import type {
  ChangeReportResponse,
  DeleteReportResponse,
  ReportDetails,
  ReportsResponse,
} from "~~/shared/apiResponses/admin/diagnostics.js";
import type { ErrorReportSettingsResponse } from "~~/shared/apiResponses/errorReports/settings.js";

import { ADMIN_ENDPOINTS } from "~~/shared/constants/admin.js";
import {
  REPORT_STATUSES,
  REPORT_TYPES,
} from "~~/shared/constants/errorReports.js";
import { SAFE_INLINE_MIME } from "~~/shared/constants/inlineMime.js";

import formatSize from "~/utils/files/formatSize.js";

import useActionLoggerStore from "~/stores/actionLogger/index.js";

import useAdminPage from "~/composables/useAdminPage.js";

import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";
import UiTag from "~/components/ui/Tag/UiTag.vue";
import CurrentPasswordConfirmDialog from "~/components/user/CurrentPasswordConfirmDialog.vue";

const TYPE_PALETTES: Record<ReportDetails["type"], AutoGeneratedPalettes> = {
  error: "red",
  suggestion: "violet",
};

const STATUS_PALETTES: Record<ReportDetails["status"], AutoGeneratedPalettes> =
  {
    new: "blue",
    inProgress: "amber",
    resolved: "green",
    rejected: "neutral",
  };

const { t, locale } = useI18n({
  useScope: "local",
});
const logger = useActionLoggerStore();
const savingSettings = shallowRef(false);
const settingsError = shallowRef(false);
const status = shallowRef("");
const type = shallowRef("");
const states = computed(() =>
  REPORT_STATUSES.map((id) => ({
    id,
    name: t(id),
  })),
);
const statuses = computed(() => [
  {
    id: "",
    name: t("allStatuses"),
  },
  ...states.value,
]);
const types = computed(() => [
  {
    id: "",
    name: t("allTypes"),
  },
  ...REPORT_TYPES.map((id) => ({
    id,
    name: t(id),
  })),
]);
const { data, failed, refresh, page, request, signal, loading } =
  useAdminPage<ReportsResponse>(ADMIN_ENDPOINTS.reports, () => ({
    type: type.value || undefined,
    status: status.value || undefined,
  }));
const detail = shallowRef<ReportDetails | null>(null);
const opened = shallowRef(false);
const confirming = shallowRef(false);
const saving = shallowRef(false);
const passwordError = shallowRef<string | null>(null);
const notice = shallowRef("");
const warning = shallowRef(false);

// Cancellation returns to the report. Successful deletion clears it first.
watch(confirming, (active) => {
  if (!active && detail.value) {
    opened.value = true;
  }
});

/**
 * Change the site default only after the administrator request succeeds.
 *
 * @param enabled - Desired visibility of the feedback control
 * @return Completion after updating the header or reporting a save failure
 */
async function saveSettings(enabled: boolean) {
  if (
    savingSettings.value ||
    logger.siteEnabled === enabled ||
    logger.siteEnabled === null
  ) {
    return;
  }
  savingSettings.value = true;
  settingsError.value = false;
  try {
    const result = await request<ErrorReportSettingsResponse>(
      ADMIN_ENDPOINTS.reportSettings,
      {
        method: "PATCH",
        body: {
          enabled,
        },
        timeout: 20_000,
        signal,
      },
      {
        onError: "silent",
      },
    );
    if (signal.aborted) {
      return;
    }
    if (result.ok) {
      logger.applySiteSetting(result.data.enabled);
    } else {
      settingsError.value =
        !result.error.cancelled && result.error.code !== 401;
    }
  } finally {
    savingSettings.value = false;
  }
}

/**
 * Display submission and action times in the browser time zone.
 *
 * @param value - UTC timestamp from the report
 * @return Localized date and time
 */
function formatDate(value: string) {
  return new Date(value).toLocaleString(locale.value);
}

/**
 * Build the protected original URL using both required identifiers.
 *
 * @param id - Parent report UUID
 * @param attachmentId - Original UUID belonging to this report
 * @return Download URL that also accepts an explicit preview flag
 */
function attachmentUrl(id: string, attachmentId: string) {
  return (
    ADMIN_ENDPOINTS.attachment +
    "?" +
    new URLSearchParams({
      id,
      attachmentId,
    })
  );
}

/**
 * Restart pagination when a feedback filter changes.
 *
 * @param field - Filter selected in the inbox
 * @param value - Selected identifier or an empty string for all values
 * @return Refresh promise or undefined when the filter is unchanged
 */
function filter(field: "type" | "status", value: string) {
  const selected = field === "type" ? type : status;
  if (selected.value === value) {
    return;
  }
  globalThis.betterActionLogger?.add(
    field === "type" ? "admin.reports.type" : "admin.reports.status",
  );
  selected.value = value;
  return refresh();
}

/**
 * Release private diagnostics when the administrator dismisses the report.
 */
function closeDetails() {
  detail.value = null;
}

/**
 * Retain the selected report while the password dialog replaces its details.
 */
function startDelete() {
  passwordError.value = null;
  opened.value = false;
  confirming.value = true;
}

/**
 * Load private diagnostics only for the selected report.
 *
 * @param id - Feedback selected from the current page
 * @return Completion after loading details or reporting a request error
 */
async function inspect(id: string) {
  if (loading.isLoading.value) {
    return;
  }
  notice.value = "";
  await loading.track(async () => {
    const result = await request<ReportDetails>(ADMIN_ENDPOINTS.report, {
      signal,
      timeout: 20_000,
      query: {
        id,
      },
    });
    if (!result.ok || signal.aborted) {
      return;
    }
    detail.value = result.data;
    opened.value = true;
  });
}

/**
 * Compare the current status on the server before accepting the selection.
 *
 * @param next - Selected workflow state
 * @return Completion after handling the update and any inbox refresh
 */
async function changeStatus(next: string) {
  const report = detail.value;
  if (!report || saving.value || next === report.status) {
    return;
  }
  globalThis.betterActionLogger?.add("admin.report.status");
  saving.value = true;
  try {
    const result = await request<ChangeReportResponse>(
      ADMIN_ENDPOINTS.reports,
      {
        method: "PATCH",
        signal,
        timeout: 20_000,
        body: {
          id: report.id,
          previous: report.status,
          status: next,
        },
      },
    );
    if (result.ok) {
      detail.value = {
        ...report,
        status: result.data.status,
      };
    } else if (result.error.code === 409) {
      opened.value = false;
      detail.value = null;
      warning.value = true;
      notice.value = t("conflict");
    } else {
      return;
    }
    await refresh(page.value);
  } finally {
    saving.value = false;
  }
}

/**
 * Confirm deletion of the selected report and its private attachments.
 *
 * @param password - Current administrator password
 * @return Completion after reporting the result and refreshing on success
 */
async function removeReport(password: string) {
  const report = detail.value;
  if (!report || saving.value || !confirming.value) {
    return;
  }
  saving.value = true;
  try {
    const result = await request<DeleteReportResponse>(
      ADMIN_ENDPOINTS.reports,
      {
        method: "DELETE",
        signal,
        timeout: 20_000,
        body: {
          id: report.id,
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
    detail.value = null;
    confirming.value = false;
    warning.value = result.data.cleanupPending;
    notice.value = t(warning.value ? "pending" : "deleted");
    await refresh(
      data.value?.items.length === 1 ? Math.max(1, page.value - 1) : page.value,
    );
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
.open_report {
  margin-inline-start: auto;
}
</style>
