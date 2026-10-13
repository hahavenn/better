<template>
  <header>
    <UiContainer
      :attached-to="'top'"
      :blocking="false"
      :full-height="true"
      :is-loading="isPageLoading"
      :with-border="isPageScrolled"
    >
      <div class="wrp_main">
        <NuxtLink
          :aria-label="$t('better.go_to')"
          :target="'_self'"
          :title="$t('better.go_to')"
          :to="$localePath(PATHS.HOME)"
        >
          <span
            aria-hidden="true"
            class="text_link main_link"
          >
            {{ $t("better._").toLowerCase() }}
          </span>
        </NuxtLink>

        <AppHeaderControls />
      </div>
    </UiContainer>
  </header>

  <main>
    <NuxtPage :transition="PAGE_TRANSITION" />
  </main>

  <UiToastHost />
</template>

<script
  lang="ts"
  setup
>
import { computed, type TransitionProps } from "vue";
import {
  useColorMode,
  useHead,
  useI18n,
  useUserSession,
  useWindowScroll,
  watch,
} from "#imports";

import PATHS from "~/constants/app/paths";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import usePageLoading from "~/composables/usePageLoading.ts";

import AppHeaderControls from "~/components/AppHeaderControls.vue";
import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";

const colorMode = useColorMode();
const { finalizePendingLocaleChange, t } = useI18n();
const { loggedIn } = useUserSession();
const { y: pageScrollY } = useWindowScroll();
const userSettingsStore = useUserSettingsStore();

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
 * Whether the page has moved from its initial scroll position
 */
const isPageScrolled = computed(() => pageScrollY.value > 0);

/**
 * Whether a page navigation is in flight
 *
 * @description
 * Outlines the app header while the next route is being resolved — the
 * container is not blocked (`blocking: false`), the header stays interactive
 */
const isPageLoading = usePageLoading();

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
  link: [
    {
      href:
        colorMode.value === "light"
          ? "/favicon_light.ico"
          : "/favicon_dark.ico",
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
  title: t("better._"),
});
</script>

<style scoped>
header {
  position: fixed;
  top: 0;

  z-index: var(--z-header);

  display: flex;
  flex-direction: column;
  align-items: center;

  width: 100%;
  height: var(--header-size);
  min-height: var(--header-size);

  .wrp_main {
    display: flex;
    flex-direction: row;
    gap: var(--s-9);
    align-items: center;
    justify-content: space-between;

    width: 100%;
    height: 100%;
  }

  .main_link {
    font-size: var(--s-10);
    font-weight: 700;
    text-decoration: underline;
  }
}

main {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  width: 100%;

  margin-top: calc(var(--header-size) + var(--s-6));
}
</style>
