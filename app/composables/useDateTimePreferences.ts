import { computed, onMounted, shallowRef } from "vue";
import { useEventListener, useI18n } from "#imports";

import isSupportedTimeZone from "~~/shared/helpers/dateTime/isSupportedTimeZone.js";

import useUserSettingsStore from "~/stores/userSettings/index.js";

/**
 * Resolve user display preferences without adding requests or shared state.
 *
 * @description
 * Browser timezone detection begins after hydration and refreshes on focus or
 * visibility changes. VueUse releases the scoped listeners on disposal.
 *
 * @return Reactive preferences, locale, effective timezone and hydration state
 */
export default function () {
  const store = useUserSettingsStore();
  const { locale } = useI18n({
    useScope: "global",
  });
  const mounted = shallowRef(false);
  const deviceTimeZone = shallowRef("UTC");
  const refresh = () => {
    try {
      deviceTimeZone.value =
        new Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      deviceTimeZone.value = "UTC";
    }
  };
  onMounted(() => {
    refresh();
    mounted.value = true;
  });
  if (import.meta.client) {
    useEventListener("focus", refresh);
    useEventListener(document, "visibilitychange", () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    });
  }
  const preferences = computed(() => store.settings);
  const supported = computed(
    () =>
      preferences.value.timeZone === null ||
      isSupportedTimeZone(preferences.value.timeZone),
  );
  const timeZone = computed(() =>
    supported.value
      ? (preferences.value.timeZone ?? deviceTimeZone.value)
      : "UTC",
  );
  return {
    locale,
    mounted,
    preferences,
    supported,
    timeZone,
  };
}
