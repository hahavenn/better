<template>
  <SettingsSubsection
    :id="SETTINGS_SECTIONS.application.subsections.dateTime.id"
    :title="$t(SETTINGS_SECTIONS.application.subsections.dateTime.titleKey)"
  >
    <div class="fields">
      <div class="fields_column">
        <UiSelect
          label-visible
          :disabled="blocked"
          :label="t('date_format')"
          :model-value="
            dateOptions.find(
              (option) => option.id === store.settings.dateFormat,
            ) ?? null
          "
          :options="dateOptions"
          @selected="selectDate"
        />
        <UiSelect
          label-visible
          :disabled="blocked"
          :label="t('time_format')"
          :model-value="
            timeOptions.find(
              (option) => option.id === store.settings.timeFormat,
            ) ?? null
          "
          :options="timeOptions"
          @selected="selectTime"
        />
        <UiCheckbox
          :disabled="blocked"
          :label="t('seconds')"
          :model-value="store.settings.timeSecondsEnabled"
          @update:model-value="save('timeSecondsEnabled', $event)"
        />
      </div>
      <div class="fields_column">
        <UiSelect
          label-visible
          :disabled="blocked"
          :label="t('week_starts_on')"
          :model-value="
            weekStartOptions.find(
              (option) => option.id === store.settings.weekStartsOn,
            ) ?? null
          "
          :options="weekStartOptions"
          @selected="selectWeekStart"
        />
        <UiSelect
          label-visible
          :disabled="blocked"
          :label="t('timezone')"
          :model-value="selectedZone"
          :options="zoneOptions"
          @selected="selectZone"
        />
        <UiAlert
          type="warning"
          v-if="!supported"
          >{{
            t("timezone_unavailable")
          }}</UiAlert
        >
        <UiCheckbox
          :disabled="blocked"
          :label="t('relative')"
          :model-value="store.settings.relativeDatesEnabled"
          @update:model-value="save('relativeDatesEnabled', $event)"
        />
      </div>
    </div>
    <p class="preview">
      <strong>{{ t("preview") }}</strong><br><DateTimeDisplay
        relative
        :value="previewTimestamp"
      />
    </p>
  </SettingsSubsection>
</template>

<i18n
  lang="json"
  src="./DateTimeSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, onMounted, shallowRef } from "vue";
import { useI18n } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types.js";
import type {
  DateTimePreferences,
  UserSettings,
} from "~~/shared/types/users.js";

import SETTINGS_SECTIONS from "~/constants/settings/sections.js";
import {
  DATE_FORMATS,
  TIME_FORMATS,
  WEEK_START_OPTIONS,
} from "~~/shared/constants/dateTime.js";

import dateTime from "~/utils/dateTime/index.js";
import isSupportedTimeZone from "~~/shared/helpers/dateTime/isSupportedTimeZone.js";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import useDateTimePreferences from "~/composables/useDateTimePreferences.js";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
import DateTimeDisplay from "~/components/shared/DateTimeDisplay/DateTimeDisplay.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const { t } = useI18n({
  useScope: "local",
});
const store = useUserSettingsStore();
const { locale, supported } = useDateTimePreferences();
const blocked = computed(
  () => !store.isLoaded || store.isLoading || store.isSaving,
);
const zones = shallowRef<string[]>([
  "UTC",
]);
const previewTimestamp = shallowRef<string | null>(null);
onMounted(() => {
  zones.value = dateTime.getTimeZones();
  const instant = new Date();
  instant.setUTCMinutes(instant.getUTCMinutes() - 1, 42, 0);
  previewTimestamp.value = instant.toISOString();
});
const dateOptions = computed(() =>
  DATE_FORMATS.map((id) => {
    const example = dateTime.formatDate("2006-11-22", {
      locale: locale.value,
      dateFormat: id,
    });
    const order =
      id === "dd/MM/yyyy"
        ? t("day_first")
        : id === "MM/dd/yyyy"
          ? t("month_first")
          : null;
    return {
      id,
      name:
        id === "locale"
          ? t("locale")
          : order
            ? `${example} (${order})`
            : (example ?? id),
    };
  }),
);
const timeOptions = computed(() =>
  TIME_FORMATS.map((id) => ({
    id,
    name:
      id === "locale" ? t("locale") : id === "24h" ? t("hour24") : t("hour12"),
  })),
);
const weekStartOptions = computed(() =>
  WEEK_START_OPTIONS.map((id) => ({
    id,
    name: id === "locale" ? t("locale") : t(id),
  })),
);
const selectedZone = computed(() => ({
  id: store.settings.timeZone ?? "device",
  name: store.settings.timeZone ?? t("device"),
}));
const zoneOptions = computed(() => {
  const selected = store.settings.timeZone;
  const names = [
    ...new Set([
      ...zones.value,
      ...(selected
        ? [
            selected,
          ]
        : []),
    ]),
  ];
  return [
    {
      id: "device",
      name: t("device"),
    },
    ...names.map((zone) => ({
      id: zone,
      name: zone,
    })),
  ];
});
/**
 * Log and persist one accepted preference through the existing settings owner.
 *
 * @template Key - Date/time preference key
 * @param key - Accepted preference
 * @param value - Validated value corresponding to that preference
 */
function save<Key extends keyof DateTimePreferences>(
  key: Key,
  value: UserSettings[Key],
) {
  if (blocked.value || store.settings[key] === value) {
    return;
  }
  globalThis.betterActionLogger?.add(`userSettings.${key}.change`);
  store.update(key, value);
}
function selectDate(option: UiSelectOption) {
  const value = DATE_FORMATS.find((format) => format === option.id);
  if (value) {
    save("dateFormat", value);
  }
}
function selectTime(option: UiSelectOption) {
  const value = TIME_FORMATS.find((format) => format === option.id);
  if (value) {
    save("timeFormat", value);
  }
}
function selectWeekStart(option: UiSelectOption) {
  const value = WEEK_START_OPTIONS.find((start) => start === option.id);
  if (value) {
    save("weekStartsOn", value);
  }
}
function selectZone(option: UiSelectOption) {
  if (blocked.value) {
    return;
  }
  if (option.id === "device" || isSupportedTimeZone(option.id)) {
    save("timeZone", option.id === "device" ? null : option.id);
  }
}
</script>

<style scoped>
.fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--s-8);

  .fields_column {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: var(--s-5);
  }

  @media (width >= 48rem) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
.preview {
  overflow-wrap: anywhere;
}
</style>
