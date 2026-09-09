<template>
  <div class="options">
    <h2>{{ $t("workspaces.options_title") }}</h2>

    <UiCheckbox
      v-if="props.type === WORKSPACE_TYPES.NOTES"
      v-model="workspaceNotesProgressBar"
      :label="$t('workspaces.progress_bar')"
    />
  </div>
</template>

<script
  lang="ts"
  setup
>
import { computed, onMounted } from "vue";

import type {
  WorkspaceType,
  WorkspaceWithSettings,
} from "~~/shared/types/workspaces/core.ts";
import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.ts";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.ts";

const props = defineProps<{
  /**
   * Selected workspace type, defines which additional options are shown
   */
  type: string;
}>();

/**
 * Workspace type-specific settings
 *
 * @description
 * `null` when the selected type has no settings or they are not initialized
 * yet; an object of the type's settings otherwise
 */
const settingsModel = defineModel<WorkspaceWithSettings["settings"] | null>({
  required: true,
});

const DEFAULT_WORKSPACE_NOTES_SETTINGS: NotesSettings = {
  progressBar: false,
};
const workspaceNotesProgressBar = computed<boolean>({
  get: () => settingsModel.value?.progressBar ?? false,
  set: (value) => {
    settingsModel.value = {
      progressBar: value,
    };
  },
});

onMounted(() => {
  switch (props.type as WorkspaceType) {
    case WORKSPACE_TYPES.NOTES: {
      settingsModel.value = DEFAULT_WORKSPACE_NOTES_SETTINGS;
      break;
    }
    default: {
      break;
    }
  }
});
</script>

<style scoped>
.options {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
}
</style>
