<template>
  <div class="options">
    <h2>{{ t("title") }}</h2>

    <UiAlert type="info">
      {{ t("defaults_notice") }}
    </UiAlert>

    <component
      :is="settingsComponent"
      v-if="settingsComponent"
      ref="panel"
      v-model="settingsModel"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./SpaceOptions.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, onMounted, useTemplateRef } from "vue";
import { useI18n } from "#imports";

import type { CreationPreparation } from "~/types/spaces/creation.js";
import type { SpaceFull, SpaceType } from "~~/shared/types/spaces/core.ts";

import SpacesHelper from "~~/shared/helpers/spaces/index.ts";

import __spaceSettingsComponentMap from "./settings/_.ts";

import UiAlert from "~/components/ui/Alert/UiAlert.vue";

const { t } = useI18n({
  useScope: "local",
});

const props = defineProps<{
  /**
   * Selected space type, defines which additional options are shown
   */
  type: SpaceType;
}>();

/**
 * Space type-specific settings
 *
 * @description
 * `null` when the selected type has no settings or they are not initialized
 * yet; an object of the type's settings otherwise
 */
const settingsModel = defineModel<SpaceFull["settings"] | null>({
  required: true,
});

/**
 * Optional creation hooks exposed by the selected type's settings form.
 *
 * @description
 * A missing preparation hook uses the normal preset. A hook returning null
 * cancels submission and lets the form display its validation error.
 */
const panel = useTemplateRef<{
  isValid?: boolean;
  prepare?: () => Promise<CreationPreparation | null>;
  tutorial?: () => string;
}>("panel");

defineExpose({
  isValid: computed(() => panel.value?.isValid ?? true),
  prepare: () => panel.value?.prepare?.(),
  tutorial: () => panel.value?.tutorial?.(),
});

const settingsComponent = computed(
  () => __spaceSettingsComponentMap[props.type],
);

onMounted(() => {
  settingsModel.value = SpacesHelper.getDefaultSettings(props.type);
});
</script>

<style scoped>
.options {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);

  width: 100%;
}
</style>
