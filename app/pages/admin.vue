<template>
  <UiSidebarLayout :is-navigation-loading="isNavigating">
    <template #title>
      <h1>{{ $t("admin.title") }}</h1>
    </template>

    <template #navigation-trigger="{ open, panelId, toggle }">
      <UiNavigationTrigger
        :icon="{
          icon: current?.icon ?? 'storage',
        }"
        :is-loading="isNavigating"
        :open="open"
        :panel-id="panelId"
        @click="toggle"
      >
        {{ current ? t(current.key) : $t("admin.storage") }}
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
            icon: 'storage',
          }"
          :to="localePath(PATHS.ADMIN_STORAGE)"
        >
          {{ $t("admin.storage") }}
          <template #children>
            <UiNavigationItem
              v-for="subsection in STORAGE_SUBSECTIONS"
              :key="subsection.id"
              :to="{
                path: localePath(PATHS.ADMIN_STORAGE),
                hash: `#${subsection.id}`,
              }"
            >
              {{ $t(subsection.titleKey) }}
            </UiNavigationItem>
          </template>
        </UiNavigationItem>
        <UiNavigationItem
          v-for="section in sections"
          :key="section.key"
          :icon="{
            icon: section.icon,
          }"
          :to="localePath(section.path)"
          >{{
            t(section.key)
          }}</UiNavigationItem
        >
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
import {
  computed,
  definePageMeta,
  useI18n,
  useLocalePath,
  useRoute,
} from "#imports";

import STORAGE_SUBSECTIONS from "~/constants/admin/storageSubsections.js";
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
const route = useRoute();
const sections = [
  {
    key: "logs",
    path: PATHS.ADMIN_LOGS,
    icon: "notes",
  },
  {
    key: "reports",
    path: PATHS.ADMIN_REPORTS,
    icon: "bug_report",
  },
  {
    key: "project",
    path: PATHS.ADMIN_PROJECT,
    icon: "info",
  },
] as const;
const current = computed(() =>
  sections.find((section) => localePath(section.path) === route.path),
);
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
    beforeNavigate: (resolvedDestination) => {
      globalThis.betterActionLogger?.add(
        resolvedDestination.hash
          ? "admin.subsection.open"
          : "admin.section.open",
      );
    },
  });
}
</script>
