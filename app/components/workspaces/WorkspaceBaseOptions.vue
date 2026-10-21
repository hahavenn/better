<template>
  <div class="options">
    <h2>
      {{ t("title") }}
    </h2>

    <UiCheckbox
      v-model="workspacePinned"
      :label="$t('workspaces.pin_to_list')"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./WorkspaceBaseOptions.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useI18n } from "#imports";

import type { WorkspaceBaseSettings } from "~~/shared/types/workspaces/baseSettings.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const { t } = useI18n({
  useScope: "local",
});

/**
 * Base workspace settings, shared by all workspace types
 *
 * @description
 * `null` while settings are not initialized yet; an object of the base
 * settings otherwise
 */
const settingsModel = defineModel<WorkspaceBaseSettings | null>({
  required: true,
});

/**
 * Is workspace pinned to the top of the workspaces list
 */
const workspacePinned = computed<boolean>({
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
