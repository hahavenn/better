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
          :aria-label="t('go_to')"
          :target="'_self'"
          :title="t('go_to')"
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
</template>

<i18n
  lang="json"
  src="./AppHeader.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useI18n, useWindowScroll } from "#imports";

import PATHS from "~/constants/app/paths";

import usePageLoading from "~/composables/usePageLoading.ts";

import AppHeaderControls from "~/components/AppHeaderControls.vue";

const { t } = useI18n({
  useScope: "local",
});
const { y: pageScrollY } = useWindowScroll();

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
</style>
