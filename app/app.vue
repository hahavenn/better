<template>
  <AppShell :title="t('better._')">
    <NuxtPage :transition="PAGE_TRANSITION" />
  </AppShell>
</template>

<script
  lang="ts"
  setup
>
import { computed, provide, type TransitionProps } from "vue";
import { useHead, useI18n, useUserSession, watch } from "#imports";

import THEME_PALETTE_KEY from "~/constants/color/themePaletteKey.js";

import useThemePaletteStore from "~/stores/themePalette.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

import AppShell from "~/components/AppShell.vue";

const { finalizePendingLocaleChange, t } = useI18n();
const { loggedIn } = useUserSession();
const userSettingsStore = useUserSettingsStore();
const themePaletteStore = useThemePaletteStore();
const themePalette = computed(() =>
  loggedIn.value && userSettingsStore.isLoaded
    ? themePaletteStore.palette
    : "neutral",
);

provide(THEME_PALETTE_KEY, themePalette);

if (loggedIn.value && !userSettingsStore.isLoaded) {
  await userSettingsStore.fetchSettings();
}

watch(loggedIn, async (isLoggedIn) => {
  if (isLoggedIn) {
    await userSettingsStore.fetchSettings();
  } else {
    userSettingsStore.reset();
  }
});

/**
 * Page transition: the outgoing page fades out before the incoming one fades in
 *
 * @description
 * `out-in` is required for the fade — otherwise both pages animate at once and
 * the layout jumps. `onBeforeEnter` awaits the pending locale change: with
 * `i18n.skipSettingLocaleOnNavigate` the locale is applied only when the
 * transition starts, so the outgoing page is not shown already translated
 */
const PAGE_TRANSITION: TransitionProps = {
  mode: "out-in",
  name: "page",
  onBeforeEnter: async () => {
    await finalizePendingLocaleChange();
  },
};

useHead({
  htmlAttrs: {
    "data-animations-disabled": computed(() =>
      userSettingsStore.settings.animationsDisabled ||
      (loggedIn.value && !userSettingsStore.isLoaded)
        ? "true"
        : undefined,
    ),
  },
});
</script>
