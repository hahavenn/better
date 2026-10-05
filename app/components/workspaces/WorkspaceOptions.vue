<template>
  <div class="options">
    <h2>{{ $t("workspaces.options_title") }}</h2>

    <component
      :is="settingsComponent"
      v-if="settingsComponent"
      v-model="settingsModel"
    />
  </div>
</template>

<script
  lang="ts"
  setup
>
import { computed, onMounted } from "vue";

import type {
  WorkspaceFull,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.ts";

import WorkspacesHelper from "~~/shared/helpers/workspaces/index.ts";

import __workspaceSettingsComponentMap from "./settings/_.ts";

const props = defineProps<{
  /**
   * Selected workspace type, defines which additional options are shown
   */
  type: WorkspaceType;
}>();

/**
 * Workspace type-specific settings
 *
 * @description
 * `null` when the selected type has no settings or they are not initialized
 * yet; an object of the type's settings otherwise
 */
const settingsModel = defineModel<WorkspaceFull["settings"] | null>({
  required: true,
});

const settingsComponent = computed(
  () => __workspaceSettingsComponentMap[props.type],
);

onMounted(() => {
  settingsModel.value = WorkspacesHelper.getDefaultSettings(props.type);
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
