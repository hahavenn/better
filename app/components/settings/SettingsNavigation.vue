<template>
  <UiNavigation
    :is-navigating="props.isNavigating"
    :label="props.navigationLabel"
    @navigate="emit('navigate', $event)"
  >
    <UiNavigationItem
      v-for="section in SETTINGS_SECTION_LIST"
      :key="section.id"
      :icon="{
        icon: section.icon,
      }"
      :to="localePath(section.path)"
    >
      {{ $t(section.titleKey) }}

      <template #children>
        <UiNavigationItem
          v-for="subsection in section.subsections"
          :key="subsection.id"
          :to="{
            hash: `#${subsection.id}`,
            path: localePath(section.path),
          }"
        >
          {{ $t(subsection.titleKey) }}
        </UiNavigationItem>
      </template>
    </UiNavigationItem>
  </UiNavigation>
</template>

<script
  lang="ts"
  setup
>
import type { RouteLocationRaw } from "vue-router";
import { useLocalePath } from "#imports";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import UiNavigation from "~/components/ui/Navigation/UiNavigation.vue";
import UiNavigationItem from "~/components/ui/Navigation/UiNavigationItem.vue";

const props = defineProps<{
  isNavigating?: boolean;
  navigationLabel: string;
}>();
const emit = defineEmits<{
  navigate: [
    destination: RouteLocationRaw,
  ];
}>();
const localePath = useLocalePath();
const SETTINGS_SECTION_LIST = Object.values(SETTINGS_SECTIONS);
</script>
