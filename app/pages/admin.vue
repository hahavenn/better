<template>
  <UiSidebarLayout :is-navigation-loading="isNavigating">
    <template #title>
      <h1>{{ $t("admin.title") }}</h1>
    </template>

    <template #navigation-trigger="{ open, panelId, toggle }">
      <UiNavigationTrigger
        :icon="{
          icon: 'admin_panel_settings',
        }"
        :is-loading="isNavigating"
        :open="open"
        :panel-id="panelId"
        @click="toggle"
      >
        {{ $t("admin.overview") }}
      </UiNavigationTrigger>
    </template>

    <template #navigation="{ close }">
      <UiNavigation
        :is-navigating="isNavigating"
        :label="t('navigation')"
        @navigate="openDestination($event, close)"
      >
        <UiNavigationItem
          :icon="{
            icon: 'admin_panel_settings',
          }"
          :to="localePath(PATHS.ADMIN)"
        >
          {{ $t("admin.overview") }}
        </UiNavigationItem>
      </UiNavigation>
    </template>

    <NuxtPage />
  </UiSidebarLayout>
</template>

<i18n
  lang="json"
  src="./admin.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import type { RouteLocationRaw } from "vue-router";
import { definePageMeta, useI18n, useLocalePath } from "#imports";

import PATHS from "~/constants/app/paths.js";

import useNavigation from "~/composables/useNavigation.js";

import UiNavigation from "~/components/ui/Navigation/UiNavigation.vue";
import UiNavigationItem from "~/components/ui/Navigation/UiNavigationItem.vue";
import UiNavigationTrigger from "~/components/ui/Navigation/UiNavigationTrigger.vue";
import UiSidebarLayout from "~/components/ui/SidebarLayout/UiSidebarLayout.vue";

definePageMeta({
  middleware: "admin-auth",
});

const { t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();
const { isNavigating, navigate } = useNavigation();

/**
 * Connect administrative navigation to the shared controller and action log.
 *
 * @param destination - Selected administrative section
 * @param close - Callback dismissing the mobile navigation panel
 * @return Completion of the accepted transition
 */
function openDestination(destination: RouteLocationRaw, close: () => void) {
  return navigate(destination, {
    onSelect: close,
    beforeNavigate: () => {
      globalThis.betterActionLogger?.add("admin.section.open");
    },
  });
}
</script>
