<template>
  <div class="setting">
    <UiCheckbox
      v-model="workspaceProgressBar"
      :label="t('progress_bar')"
    />
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "progress_bar": "Progress bar"
  },
  "ru": {
    "progress_bar": "Шкала прогресса"
  }
}
</i18n>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useI18n } from "#imports";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import useWorkspacesStore from "~/stores/workspaces/index.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const { t } = useI18n({
  useScope: "local",
});

const workspacesStore = useWorkspacesStore();
const activeWorkspace = useActiveWorkspace();

/**
 * Full active workspace (notes with their values and settings)
 *
 * @description
 * The full workspace is provided by the workspaces store via
 * `useActiveWorkspace()`; until it is loaded, the composable returns the
 * base workspace, which has no `settings`
 */
const notesFullWorkspace = computed(() => {
  const workspace = activeWorkspace.value;
  return workspace?.type === WORKSPACE_TYPES.NOTES && "values" in workspace
    ? workspace
    : null;
});

/**
 * Notes workspace progress bar setting
 *
 * @description
 * Read from the active workspace settings; every toggle is saved right away
 * via the workspaces PATCH endpoint, then the full workspace is re-fetched
 * to update the progress bar in the content
 */
const workspaceProgressBar = computed<boolean>({
  get: () => notesFullWorkspace.value?.settings.progressBar ?? false,
  set: async (value) => {
    const workspaceId = activeWorkspace.value?.id;
    if (!workspaceId) {
      return;
    }

    const result = await workspacesStore.update(workspaceId, {
      settings: {
        progressBar: value,
      },
    });

    if (!result.ok) {
      return;
    }

    await workspacesStore.fetchFull(workspaceId);
  },
});
</script>

<style scoped>
.setting {
  white-space: nowrap;
  padding: var(--s-3);
}
</style>
