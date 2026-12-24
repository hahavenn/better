<template>
  <section
    class="storage_settings"
    :aria-labelledby="headingId"
  >
    <h2 :id="headingId">{{ $t("admin.storage") }}</h2>

    <UiAlert
      type="error"
      v-if="error"
      >{{
        error
      }}</UiAlert
    >
    <UiAlert
      type="warning"
      v-if="conflict"
      >{{
        t("conflict")
      }}</UiAlert
    >

    <form
      novalidate
      v-if="overview"
      @submit.prevent="prepareSave"
    >
      <UiSubsections>
        <section
          class="subsection"
          :aria-labelledby="`${headingId}-uploads`"
          :id="STORAGE_SUBSECTIONS.uploads.id"
        >
          <h3 :id="`${headingId}-uploads`">
            {{ tGlobal(STORAGE_SUBSECTIONS.uploads.titleKey) }}
          </h3>
          <UiAlert>{{ t("explanation.file") }}</UiAlert>
          <UiInput
            type="number"
            v-model="fileMB"
            :error="fieldErrors.maxFileBytes"
            :label="t('fields.file')"
            :label-visible="true"
            :min="0.000_001"
            :required="true"
            :submit-on-enter="true"
          />
        </section>

        <UiDivider />

        <section
          class="subsection"
          :aria-labelledby="`${headingId}-disk`"
          :id="STORAGE_SUBSECTIONS.disk.id"
        >
          <div class="disk_heading">
            <h3 :id="`${headingId}-disk`">
              {{ tGlobal(STORAGE_SUBSECTIONS.disk.titleKey) }}
            </h3>
            <UiSwitcherSegmented
              v-model="statisticsUnit"
              :title="t('statistics_unit')"
              :values="STATISTICS_UNITS"
              @change="recordUnitChange"
            >
              <template #gb>{{ t("gb") }}</template>
              <template #mb>{{ t("mb") }}</template>
            </UiSwitcherSegmented>
          </div>
          <figure
            class="disk_usage"
            v-if="diskUsage"
          >
            <figcaption>
              {{
                t("usage.summary", {
                  occupied: formatBytes(diskUsage.occupied, statisticsUnit),
                  total: formatBytes(diskUsage.total, statisticsUnit),
                })
              }}
            </figcaption>
            <div
              aria-hidden="true"
              class="usage_bar"
            >
              <span
                v-for="segment in diskUsage.segments"
                :key="segment.key"
                :class="segment.key"
                :style="{
                  width: `${(segment.bytes / diskUsage.total) * 100}%`,
                }"
              />
            </div>
            <ul>
              <li
                v-for="segment in diskUsage.segments"
                :key="segment.key"
              >
                <span
                  aria-hidden="true"
                  class="swatch"
                  :class="segment.key"
                />
                <span>{{ t(`usage.${segment.key}`) }}</span>
                <strong>{{
                  formatBytes(segment.bytes, statisticsUnit)
                }}</strong>
              </li>
            </ul>
          </figure>
          <table
            class="statistics"
            :aria-labelledby="`${headingId}-disk`"
          >
            <thead>
              <tr>
                <th scope="col">{{ t("statistics_columns.name") }}</th>
                <th scope="col">{{ t("statistics_columns.space") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="stat in statistics"
                :key="stat.key"
              >
                <th scope="row">{{ t(`statistics.${stat.key}`) }}</th>
                <td>
                  {{
                    stat.bytes === null
                      ? t("unavailable")
                      : formatBytes(stat.bytes, statisticsUnit)
                  }}
                </td>
              </tr>
            </tbody>
          </table>
          <UiAlert
            type="warning"
            v-if="!overview.capacity"
            >{{
              t("capacity_unavailable")
            }}</UiAlert
          >
          <UiAlert
            type="warning"
            v-if="overview.capacity && overview.capacity.availableBytes === 0"
          >
            {{ t("capacity_exhausted") }}
          </UiAlert>
          <div class="disk_limits">
            <UiInput
              type="number"
              v-model="reserveGB"
              :error="fieldErrors.reserveBytes"
              :label="t('fields.reserve')"
              :label-visible="true"
              :max="maximumReserveGB"
              :min="0"
              :required="true"
              :submit-on-enter="true"
            />
            <UiInput
              type="number"
              v-model="quotaGB"
              :error="fieldErrors.maxStorageBytes"
              :label="t('fields.quota')"
              :label-visible="true"
              :max="maximumQuotaGB"
              :min="minimumQuotaGB"
              :required="true"
              :submit-on-enter="true"
            />
          </div>
          <UiAlert type="info">
            <p>
              <strong class="definition_term">{{
                t("explanation.reserve.name")
              }}</strong>
              {{ t("explanation.reserve.description") }}
            </p>
            <p>
              <strong class="definition_term">{{
                t("explanation.quota.name")
              }}</strong>
              {{ t("explanation.quota.description") }}
            </p>
          </UiAlert>
        </section>
      </UiSubsections>
      <UiButton
        data-action-log="admin.storage.review"
        type="submit"
        :disabled="!canSave"
      >
        {{ $t("action.save") }}
      </UiButton>
    </form>

    <CurrentPasswordConfirmDialog
      confirm-action-log="admin.storage.save"
      v-model="confirming"
      :clear-on-confirm="true"
      :confirm-label="$t('action.save')"
      :description="t('confirmation.description')"
      :error="passwordError"
      :is-loading="saving"
      :title="t('confirmation.title')"
      @change="passwordError = null"
      @confirmed="save"
    >
      <template #summary>
        <div class="changes">
          <table>
            <caption>
              {{ t("confirmation.changes") }}
            </caption>
            <thead>
              <tr>
                <th scope="col">{{ t("confirmation.setting") }}</th>
                <th scope="col">{{ t("confirmation.before") }}</th>
                <th scope="col">{{ t("confirmation.after") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="change in changes"
                :key="change.key"
              >
                <th scope="row">{{ change.label }}</th>
                <td>{{ formatBytes(change.before) }}</td>
                <td>{{ formatBytes(change.after) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </CurrentPasswordConfirmDialog>
  </section>
</template>

<i18n
  lang="json"
  src="./StorageSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  onMounted,
  onScopeDispose,
  shallowRef,
  useId,
} from "vue";
import { useI18n, useRoute } from "#imports";

import type {
  StorageOverview,
  StorageSettings,
} from "~~/shared/types/storage.js";

import STORAGE_SUBSECTIONS from "~/constants/admin/storageSubsections.js";
import { STORAGE_ENDPOINT } from "~~/shared/constants/storage.js";

import storageMessageKey from "~/utils/errors/storageMessageKey.js";

import StorageSettingsSchema from "~~/shared/schemas/storage/settings.js";

import useContainerLoading from "~/composables/useContainerLoading.js";
import useSafeFetch from "~/composables/useSafeFetch.js";
import useToast from "~/composables/useToast.js";

import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";
import UiSwitcherSegmented from "~/components/ui/Switcher/Segmented/UiSwitcherSegmented.vue";
import CurrentPasswordConfirmDialog from "~/components/user/CurrentPasswordConfirmDialog.vue";

const MB = 1_000_000;
const GB = 1_000_000_000;
const STATISTICS_UNITS = [
  "gb",
  "mb",
] as const;
const { t, locale } = useI18n({
  useScope: "local",
});
const { t: tGlobal } = useI18n({
  useScope: "global",
});
const headingId = useId();
const route = useRoute();
const request = useSafeFetch();
const loading = useContainerLoading();
const toast = useToast();
const lifetime = new AbortController();
onScopeDispose(() => lifetime.abort());

const overview = shallowRef<StorageOverview | null>(null);
const statisticsUnit = shallowRef<(typeof STATISTICS_UNITS)[number]>("gb");
const fileMB = shallowRef("");
const quotaGB = shallowRef("");
const reserveGB = shallowRef("");
const error = shallowRef<string | null>(null);
const passwordError = shallowRef<string | null>(null);
const conflict = shallowRef(false);
const refreshing = shallowRef(false);
const saving = shallowRef(false);
const confirming = shallowRef(false);
const pending = shallowRef<StorageSettings | null>(null);
const draft = computed<StorageSettings>(() => ({
  maxFileBytes: Math.round(Number(fileMB.value) * MB),
  maxStorageBytes: Math.round(Number(quotaGB.value) * GB),
  reserveBytes: Math.round(Number(reserveGB.value) * GB),
  revision: overview.value?.settings.revision ?? 0,
}));
const minimumQuotaGB = computed(
  () =>
    Math.max(
      1,
      (overview.value?.capacity?.usedBytes ?? 0) +
        (overview.value?.capacity?.reservedBytes ?? 0),
    ) / GB,
);
const maximumQuotaGB = computed(
  () =>
    Math.max(
      0,
      Math.min(
        Number.MAX_SAFE_INTEGER,
        (overview.value?.capacity?.usedBytes ?? 0) +
          (overview.value?.capacity?.diskFreeBytes ?? 0) -
          draft.value.reserveBytes,
      ),
    ) / GB,
);
const maximumReserveGB = computed(
  () =>
    Math.max(
      0,
      (overview.value?.capacity?.diskFreeBytes ?? 0) -
        (overview.value?.capacity?.reservedBytes ?? 0),
    ) / GB,
);
/**
 * Associate each policy violation with its editable field.
 *
 * @description
 * Check individual values before dependent limits, so an empty or invalid
 * reserve does not incorrectly invalidate the otherwise valid file quota.
 * Capacity-dependent checks wait for an authoritative filesystem snapshot.
 * When individually feasible values exceed capacity together, mark both fields.
 */
const fieldErrors = computed(() => {
  const errors: Record<
    Exclude<keyof StorageSettings, "revision">,
    string | null
  > = {
    maxFileBytes: null,
    maxStorageBytes: null,
    reserveBytes: null,
  };
  if (!overview.value) {
    return errors;
  }
  if (
    !(
      fileMB.value.trim() &&
      StorageSettingsSchema.shape.maxFileBytes.safeParse(
        draft.value.maxFileBytes,
      ).success
    )
  ) {
    errors.maxFileBytes = t(
      draft.value.maxFileBytes > Number.MAX_SAFE_INTEGER
        ? "validation.too_large"
        : "validation.file_required",
    );
  }
  if (
    !(
      quotaGB.value.trim() &&
      StorageSettingsSchema.shape.maxStorageBytes.safeParse(
        draft.value.maxStorageBytes,
      ).success
    )
  ) {
    errors.maxStorageBytes = t(
      draft.value.maxStorageBytes > Number.MAX_SAFE_INTEGER
        ? "validation.too_large"
        : "validation.quota_required",
    );
  }
  if (
    !(
      reserveGB.value.trim() &&
      Number(reserveGB.value) >= 0 &&
      StorageSettingsSchema.shape.reserveBytes.safeParse(
        draft.value.reserveBytes,
      ).success
    )
  ) {
    errors.reserveBytes = t(
      draft.value.reserveBytes > Number.MAX_SAFE_INTEGER
        ? "validation.too_large"
        : "validation.reserve_required",
    );
  }
  const fileValid = errors.maxFileBytes === null;
  const quotaValid = errors.maxStorageBytes === null;
  const reserveValid = errors.reserveBytes === null;
  if (
    fileValid &&
    quotaValid &&
    draft.value.maxFileBytes > draft.value.maxStorageBytes
  ) {
    errors.maxFileBytes = t("validation.file_exceeds_quota");
    errors.maxStorageBytes = t("validation.quota_below_file");
  }
  if (overview.value.capacity) {
    if (
      reserveValid &&
      draft.value.reserveBytes > maximumReserveGB.value * GB
    ) {
      errors.reserveBytes = t("validation.reserve_above_disk");
    }
    if (quotaValid && draft.value.maxStorageBytes < minimumQuotaGB.value * GB) {
      errors.maxStorageBytes = t("validation.quota_below_used");
    } else if (
      quotaValid &&
      reserveValid &&
      errors.reserveBytes === null &&
      draft.value.maxStorageBytes > maximumQuotaGB.value * GB
    ) {
      if (
        draft.value.reserveBytes > 0 &&
        draft.value.maxStorageBytes <=
          overview.value.capacity.usedBytes +
            overview.value.capacity.diskFreeBytes
      ) {
        errors.maxStorageBytes = t("validation.quota_with_reserve_above_disk");
        errors.reserveBytes = t("validation.reserve_with_quota_above_disk");
      } else {
        errors.maxStorageBytes = t("validation.quota_above_disk");
      }
    }
  }
  return errors;
});
const hasValidationErrors = computed(() =>
  Object.values(fieldErrors.value).some((message) => message !== null),
);
const changed = computed(
  () =>
    overview.value &&
    [
      "maxFileBytes",
      "maxStorageBytes",
      "reserveBytes",
    ].some(
      (key) =>
        draft.value[key as keyof StorageSettings] !==
        overview.value?.settings[key as keyof StorageSettings],
    ),
);
const canSave = computed(() =>
  Boolean(
    overview.value?.capacity &&
      changed.value &&
      StorageSettingsSchema.safeParse(draft.value).success &&
      !hasValidationErrors.value &&
      !refreshing.value &&
      !saving.value &&
      !conflict.value,
  ),
);

/**
 * Split the partition snapshot into non-overlapping portions.
 *
 * @description
 * The database may live elsewhere and logical file sizes do not measure
 * allocated blocks. Use filesystem totals for occupancy. Limit each free
 * portion to the bytes still present if another process consumed the reserve.
 */
const diskUsage = computed(() => {
  const snapshot = overview.value;
  if (!snapshot?.capacity?.diskTotalBytes) {
    return null;
  }

  const {
    diskTotalBytes: total,
    diskFreeBytes: free,
    reservedBytes,
    availableBytes,
  } = snapshot.capacity;
  const occupied = total - free;
  const pendingUploads = Math.min(free, reservedBytes);
  const reserve = Math.min(
    free - pendingUploads,
    snapshot.settings.reserveBytes,
  );
  const outsideQuota = free - pendingUploads - reserve - availableBytes;

  return {
    occupied,
    total,
    segments: [
      {
        key: "occupied",
        bytes: occupied,
      },
      {
        key: "pending_uploads",
        bytes: pendingUploads,
      },
      {
        key: "reserve",
        bytes: reserve,
      },
      {
        key: "available",
        bytes: availableBytes,
      },
      {
        key: "outside_quota",
        bytes: outsideQuota,
      },
    ],
  };
});

const statistics = computed(() => {
  const info = overview.value?.capacity;
  return [
    {
      key: "total",
      bytes: info?.diskTotalBytes ?? null,
    },
    {
      key: "free",
      bytes: info?.diskFreeBytes ?? null,
    },
    {
      key: "used",
      bytes: info?.usedBytes ?? null,
    },
    {
      key: "database",
      bytes: overview.value?.databaseBytes ?? null,
    },
    {
      key: "reserved",
      bytes: info?.reservedBytes ?? null,
    },
    {
      key: "available",
      bytes: info?.availableBytes ?? null,
    },
  ];
});
const changes = computed(() => {
  const current = overview.value?.settings;
  const next = pending.value;
  if (!(current && next)) {
    return [];
  }
  return (
    [
      {
        key: "maxFileBytes",
        label: t("fields.file"),
      },
      {
        key: "maxStorageBytes",
        label: t("fields.quota"),
      },
      {
        key: "reserveBytes",
        label: t("fields.reserve"),
      },
    ] as const
  )
    .filter(({ key }) => current[key] !== next[key])
    .map(({ key, label }) => ({
      key,
      label,
      before: current[key],
      after: next[key],
    }));
});

/**
 * Format a byte quantity using the selected decimal unit.
 *
 * @param bytes - Policy or capacity quantity in bytes
 * @param unit - Display unit, defaulting to gigabytes for policy confirmation
 * @return Localized number with the selected unit label
 */
function formatBytes(
  bytes: number,
  unit: (typeof STATISTICS_UNITS)[number] = "gb",
) {
  return (
    new Intl.NumberFormat(locale.value, {
      maximumFractionDigits: 3,
    }).format(bytes / (unit === "gb" ? GB : MB)) +
    " " +
    t(unit)
  );
}

/**
 * Record an accepted statistics unit change without storing the selected value.
 *
 * @return Nothing; adds the stable feature action to the session action log
 */
function recordUnitChange() {
  globalThis.betterActionLogger?.add("admin.storage.statisticsUnit.change");
}

/**
 * Replace editable sizes after an authoritative load or successful save.
 *
 * @param settings - Accepted server policy expressed in bytes
 * @return Nothing; updates the local megabyte and gigabyte inputs
 */
function accept(settings: StorageSettings) {
  fileMB.value = String(settings.maxFileBytes / MB);
  quotaGB.value = String(settings.maxStorageBytes / GB);
  reserveGB.value = String(settings.reserveBytes / GB);
}

/**
 * Load the current policy and capacity when the settings view opens.
 *
 * @return Completion after the region loading state has been released
 */
async function refresh() {
  if (refreshing.value || saving.value) {
    return;
  }
  refreshing.value = true;
  try {
    await loading.track(async () => {
      const result = await request<StorageOverview>(
        STORAGE_ENDPOINT,
        {
          signal: lifetime.signal,
          timeout: 20_000,
        },
        {
          onError: "silent",
        },
      );
      if (result.ok) {
        overview.value = result.data;
        accept(result.data.settings);
        conflict.value = false;
        error.value = null;
      } else if (!result.error.cancelled && result.error.code !== 401) {
        error.value =
          result.error.code === 507
            ? tGlobal(storageMessageKey(result.error.message))
            : t("load_failed");
      }
    });
  } finally {
    refreshing.value = false;
  }
}

/**
 * Freeze the valid draft shown in the password confirmation dialog.
 *
 * @description
 * The mutation later submits this exact snapshot and revision, so the displayed
 * before/after values match the administrator's confirmation.
 */
function prepareSave() {
  if (!canSave.value) {
    return;
  }
  pending.value = {
    ...draft.value,
  };
  passwordError.value = null;
  confirming.value = true;
}

/**
 * Submit the reviewed settings and password in one guarded mutation.
 *
 * @param password - Current password emitted by the confirmation dialog
 * @return Completion with the accepted policy or retained draft and error state
 */
async function save(password: string) {
  if (saving.value || !pending.value) {
    return;
  }
  saving.value = true;
  passwordError.value = null;
  try {
    const result = await request<StorageOverview>(
      STORAGE_ENDPOINT,
      {
        method: "PATCH",
        body: {
          ...pending.value,
          password,
        },
        signal: lifetime.signal,
        timeout: 20_000,
      },
      {
        onError: "silent",
      },
    );
    if (result.ok) {
      overview.value = result.data;
      accept(result.data.settings);
      confirming.value = false;
      pending.value = null;
      conflict.value = false;
      error.value = null;
      toast.show({
        description: t("saved"),
        type: "success",
      });
    } else if (!result.error.cancelled && result.error.code !== 401) {
      if (result.error.code === 403) {
        passwordError.value = t("password_failed");
      } else {
        confirming.value = false;
        if (result.error.code === 409) {
          conflict.value = true;
        } else {
          error.value =
            result.error.code === 507
              ? tGlobal(storageMessageKey(result.error.message))
              : t(
                  result.error.code === 422
                    ? "bounds_changed"
                    : result.error.code === 0
                      ? "save_unknown"
                      : "save_failed",
                );
        }
      }
    }
  } finally {
    saving.value = false;
  }
}

/**
 * Restore a requested subsection once the asynchronous content is rendered.
 *
 * @description
 * Initial hash navigation may run before the server response creates the form.
 * Read the current hash after loading and ignore late completion after unmount.
 */
onMounted(async () => {
  await refresh();
  await nextTick();
  if (!overview.value || lifetime.signal.aborted) {
    return;
  }
  const subsection = Object.values(STORAGE_SUBSECTIONS).find(
    ({ id }) => route.hash === `#${id}`,
  );
  if (subsection) {
    document.getElementById(subsection.id)?.scrollIntoView();
  }
});
</script>

<style scoped>
.changes {
  overflow-x: auto;
  & table {
    width: 100%;
    border-collapse: collapse;
  }
  & th,
  & td {
    text-align: start;
    padding: var(--s-4);
    border-bottom: var(--outline-1) solid var(--plt-neutral-border-default);
  }
  & caption {
    text-align: start;
    padding-block: var(--s-4);
  }
}
.storage_settings {
  display: flex;
  flex-direction: column;
  gap: var(--s-8);
  min-width: 0;
  & .definition_term {
    text-decoration: underline;
  }
  & form {
    display: flex;
    flex-direction: column;
    gap: var(--s-8);
  }
  & .subsection {
    display: flex;
    flex-direction: column;
    gap: var(--s-6);
    min-width: 0;
    scroll-margin-top: calc(
      var(--header-size) +
      var(--s-6) +
      var(--s-13) +
      var(--s-6)
    );
    @media (width >= 48rem) {
      scroll-margin-top: calc(
        var(--header-size) +
        var(--s-6) +
        var(--s-16) +
        var(--s-6)
      );
    }
    @media (width >= 80rem) {
      scroll-margin-top: calc(var(--header-size) + var(--s-6));
    }
  }
  & .disk_limits {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--s-6);
    @media (width >= 48rem) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  & .disk_heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-6);
  }
  & .disk_usage {
    display: grid;
    gap: var(--s-6);
    margin: 0;
    min-width: 0;

    figcaption {
      font-weight: 600;
    }

    .usage_bar {
      display: flex;
      height: var(--s-9);
      overflow: hidden;
      border-radius: var(--br-1);
    }

    ul {
      display: grid;
      gap: var(--s-5);
    }

    li {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: var(--s-5);
      overflow-wrap: anywhere;

      strong {
        font-variant-numeric: tabular-nums;
        font-weight: 600;
        white-space: nowrap;
      }
    }

    .swatch {
      width: var(--s-7);
      height: var(--s-7);
      border-radius: var(--s-2);
    }

    .occupied {
      background-color: var(--plt-cobalt-bg-default);
    }
    .pending_uploads {
      background-color: var(--plt-orange-bg-default);
    }
    .reserve {
      background-color: var(--plt-violet-bg-default);
    }
    .available {
      background-color: var(--plt-emerald-bg-default);
    }
    .outside_quota {
      background-color: var(--plt-neutral-bg-default);
    }
  }

  & .statistics {
    width: 100%;
    border-collapse: collapse;
    & th,
    & td {
      padding: var(--s-4);
      border-bottom: var(--outline-1) solid var(--plt-neutral-border-default);
      text-align: start;
      overflow-wrap: anywhere;
    }
    & tbody th {
      font-weight: 400;
    }
    & thead th:last-child,
    & td {
      width: 1%;
      white-space: nowrap;
      overflow-wrap: normal;
    }
    & td {
      font-weight: 600;
    }
  }
}
</style>
