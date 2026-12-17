<template>
  <AppHeader />

  <main>
    <slot></slot>
  </main>

  <ClientOnly><UploadsPanel v-if="loggedIn" /></ClientOnly>
  <UiToastHost />
</template>

<script
  lang="ts"
  setup
>
import { computed, provide } from "vue";
import { useColorMode, useHead, useUserSession, watch } from "#imports";

import THEME_PALETTE_KEY from "~/constants/color/themePaletteKey.js";

import useProfileAvatarStore from "~/stores/profile/avatar.js";
import useThemePaletteStore from "~/stores/themePalette.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

import AppHeader from "~/components/AppHeader.vue";
import UploadsPanel from "~/components/shared/uploads/UploadsPanel.vue";
import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";

const props = defineProps<{
  /**
   * Localized document title supplied by the current page or error screen.
   */
  title: string;
}>();

const colorMode = useColorMode();
const { loggedIn } = useUserSession();
const avatarStore = useProfileAvatarStore();
const userSettingsStore = useUserSettingsStore();
const themePaletteStore = useThemePaletteStore();

/**
 * Share the user's appearance with regular pages and the global error screen.
 *
 * @description
 * The shell remains the common owner when Nuxt replaces app.vue with error.vue.
 * Unknown or anonymous settings use neutral; Pinia preserves the document's
 * random palette across shell replacement. Vue disposes the session watcher
 * with this shell, while the settings store guards late session responses.
 */
const themePalette = computed(() =>
  loggedIn.value && userSettingsStore.isLoaded
    ? themePaletteStore.palette
    : "neutral",
);

provide(THEME_PALETTE_KEY, themePalette);

watch(loggedIn, async (isLoggedIn) => {
  if (isLoggedIn) {
    await Promise.all([
      userSettingsStore.fetchSettings(),
      avatarStore.load(),
    ]);
  } else {
    userSettingsStore.reset();
    avatarStore.reset();
  }
});

useHead({
  htmlAttrs: {
    "data-animations-disabled": computed(() =>
      userSettingsStore.settings.animationsDisabled ||
      (loggedIn.value && !userSettingsStore.isLoaded)
        ? "true"
        : undefined,
    ),
  },
  link: [
    {
      href: computed(() =>
        colorMode.value === "light"
          ? "/favicon_light.ico"
          : "/favicon_dark.ico",
      ),
      rel: "icon",
    },
  ],
  meta: [
    {
      content: "width=device-width, initial-scale=1",
      name: "viewport",
    },
    {
      charset: "utf-8",
    },
  ],
  title: computed(() => props.title),
});

if (loggedIn.value) {
  await Promise.all([
    userSettingsStore.fetchSettings(),
    avatarStore.load(),
  ]);
}
</script>

<style scoped>
main {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  width: 100%;

  margin-top: calc(var(--header-size) + var(--s-6));
}
</style>
