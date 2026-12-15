<template>
  <span v-if="!display">{{ props.emptyLabel ?? "—" }}</span>
  <template v-else>
    <time :datetime="props.value ?? undefined">{{ display }}</time>
    <span
      class="text_small"
      v-if="props.kind === 'timestamp' && !supported"
    >
      {{ t("timezone_fallback") }}</span
    >
  </template>
</template>

<i18n
  lang="json"
  src="./DateTimeDisplay.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, shallowRef, watch } from "vue";
import {
  useDocumentVisibility,
  useEventListener,
  useI18n,
  useIntervalFn,
} from "#imports";

import type { DateTimeDisplayProps } from "./types.js";

import { ISO_DATETIME_REGEX } from "~~/shared/constants/regexes.js";

import dateTime from "~/utils/dateTime/index.js";

import useDateTimePreferences from "~/composables/useDateTimePreferences.js";

const props = withDefaults(defineProps<DateTimeDisplayProps>(), {
  kind: "timestamp",
  mode: "dateTime",
  relative: false,
});
const { t } = useI18n({
  useScope: "local",
});
const { locale, mounted, preferences, supported, timeZone } =
  useDateTimePreferences();
const now = shallowRef(new Date(0));
const visibility = useDocumentVisibility();
const refresh = () => {
  now.value = new Date();
};
const { pause, resume } = useIntervalFn(refresh, 60_000, {
  immediate: false,
});
const needsClock = computed(
  () =>
    props.kind === "timestamp" &&
    props.relative &&
    preferences.value.relativeDatesEnabled &&
    Boolean(props.value),
);
// One visible relative display owns one minute clock. VueUse releases it on
// scope disposal; hidden tabs and exact-only displays do not keep it running.
watch(
  [
    mounted,
    visibility,
    needsClock,
    () => props.value,
    timeZone,
  ],
  ([ready, visible, clock]) => {
    pause();
    if (ready) {
      refresh();
    }
    if (ready && visible === "visible" && clock) {
      resume();
    }
  },
  {
    immediate: true,
  },
);
if (import.meta.client) {
  useEventListener("focus", refresh);
}
const display = computed(() => {
  if (!props.value) {
    return null;
  }
  if (props.kind === "date") {
    return dateTime.formatDate(props.value, {
      locale: locale.value,
      dateFormat: preferences.value.dateFormat,
    });
  }
  if (
    !(
      mounted.value &&
      ISO_DATETIME_REGEX.test(props.value) &&
      Number.isFinite(new Date(props.value).getTime())
    )
  ) {
    return null;
  }
  if (new Date(props.value).toISOString() !== props.value) {
    return null;
  }
  const formatted = dateTime.formatTimestamp(props.value, {
    locale: locale.value,
    timeZone: timeZone.value,
    preferences: preferences.value,
    now: now.value,
    relativeLabels: {
      today: t("today"),
      yesterday: t("yesterday"),
      monthAgo: t("month_ago"),
      yearAgo: t("year_ago"),
    },
  });
  if (formatted.date === "—" || formatted.time === "—") {
    return null;
  }
  const exact =
    props.mode === "date"
      ? formatted.date
      : props.mode === "time"
        ? formatted.time
        : t("date_time", {
            date: formatted.date,
            time: formatted.time,
          });
  return props.relative && formatted.relative
    ? t("with_relative", {
        exact,
        relative: formatted.relative,
      })
    : exact;
});
</script>
