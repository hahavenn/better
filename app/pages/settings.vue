<template>
  <UiSidebarLayout
    :is-loading="userSettingsStore.isSaving"
    :is-navigation-loading="isNavigating"
  >
    <template #title>
      <h1>{{ $t("settings._") }}</h1>
    </template>

    <template #navigation-trigger="{ open, panelId, toggle }">
      <UiNavigationTrigger
        :icon="{
          icon: activeSection.icon,
        }"
        :is-loading="isNavigating"
        :open="open"
        :panel-id="panelId"
        @click="toggle"
      >
        {{
          tLocal("current_section", {
            section: $t(activeSection.titleKey),
          })
        }}
      </UiNavigationTrigger>
    </template>

    <template #navigation="{ close }">
      <SettingsNavigation
        :is-navigating="isNavigating"
        :navigation-label="tLocal('navigation')"
        @navigate="openDestination($event, close)"
      />
    </template>

    <NuxtPage />
  </UiSidebarLayout>
</template>

<i18n
  lang="json"
  src="./settings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import type { RouteLocationRaw } from "vue-router";
import { definePageMeta, useI18n, useLocalePath, useRoute } from "#imports";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import useUserSettingsStore from "~/stores/userSettings/index.js";

import useNavigation from "~/composables/useNavigation.js";

import SettingsNavigation from "~/components/settings/SettingsNavigation.vue";
import UiNavigationTrigger from "~/components/ui/Navigation/UiNavigationTrigger.vue";
import UiSidebarLayout from "~/components/ui/SidebarLayout/UiSidebarLayout.vue";

definePageMeta({
  middleware: "settings-auth",
});

const localePath = useLocalePath();
const route = useRoute();
const { t: tLocal } = useI18n({
  useScope: "local",
});
const userSettingsStore = useUserSettingsStore();
const { isNavigating, navigate } = useNavigation();
const activeSection = computed(
  () =>
    Object.values(SETTINGS_SECTIONS).find(
      (section) => route.path === localePath(section.path),
    ) ?? SETTINGS_SECTIONS.account,
);

/**
 * Connect reusable navigation to the layout and settings action semantics.
 *
 * @param destination - Selected internal route
 * @param close - Layout callback closing the mobile dropdown
 * @return Completion of accepted navigation
 */
function openDestination(destination: RouteLocationRaw, close: () => void) {
  return navigate(destination, {
    onSelect: close,
    beforeNavigate: (resolvedDestination) => {
      globalThis.betterActionLogger?.add(
        resolvedDestination.hash
          ? "settings.subsection.open"
          : "settings.section.open",
      );
    },
  });
}
</script>
