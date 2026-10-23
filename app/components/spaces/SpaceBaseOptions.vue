<template>
  <div class="options">
    <h2>
      {{ t("title") }}
    </h2>

    <UiCheckbox
      v-model="spacePinned"
      :label="$t('spaces.pin_to_list')"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./SpaceBaseOptions.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useI18n } from "#imports";

import type { SpaceBaseSettings } from "~~/shared/types/spaces/baseSettings.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const { t } = useI18n({
  useScope: "local",
});

/**
 * Base space settings, shared by all space types
 *
 * @description
 * `null` while settings are not initialized yet; an object of the base
 * settings otherwise
 */
const settingsModel = defineModel<SpaceBaseSettings | null>({
  required: true,
});

/**
 * Is space pinned to the top of the spaces list
 */
const spacePinned = computed<boolean>({
  get: () => settingsModel.value?.pinned ?? false,
  set: (value) => {
    settingsModel.value = {
      pinned: value,
    };
  },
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
