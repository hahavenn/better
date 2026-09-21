<template>
  <UiButton
    :aria-label="isMobile ? t('add_note') : undefined"
    :no-background="true"
    :square="isMobile"
    @click="toggleAddNote"
  >
    <UiIcon :icon="'add'" />
    <span v-if="!isMobile">
      {{ t("add_note") }}
    </span>
  </UiButton>

  <UiDropdown
    :align="'right'"
    :outside-close="true"
  >
    <!-- biome-ignore lint/correctness/noUndeclaredVariables: destructured slot props are valid Vue template syntax — Biome false positive, https://github.com/biomejs/biome/issues/11867 -->
    <template #trigger="{ open, toggle }">
      <!-- biome-ignore lint/correctness/noUndeclaredVariables: destructured slot props are valid Vue template syntax — Biome false positive, https://github.com/biomejs/biome/issues/11867 -->
      <UiButton
        :aria-expanded="open"
        :aria-label="isMobile ? t('settings') : undefined"
        :no-background="true"
        :square="isMobile"
        @click="toggle"
      >
        <UiIcon :icon="'settings'" />
        <span v-if="!isMobile">
          {{ t("settings") }}
        </span>
      </UiButton>
    </template>

    <div class="setting">
      <UiCheckbox
        v-model="workspaceProgressBar"
        :label="t('progress_bar')"
      />
    </div>
  </UiDropdown>
</template>

<i18n lang="json">
{
  "en": {
    "add_note": "Add note",
    "settings": "Settings",
    "progress_bar": "Progress bar"
  },
  "ru": {
    "add_note": "Добавить заметку",
    "settings": "Настройки",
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
import useBreakpoints from "~/composables/useBreakpoints.ts";

import useNotesContentState from "../content/notes/state.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const { t } = useI18n({
  useScope: "local",
});

const { isMobile } = useBreakpoints();

const workspacesStore = useWorkspacesStore();
const activeWorkspace = useActiveWorkspace();

const { isNoteAdding } = useNotesContentState();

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

/**
 * Toggle the new-note placeholder mode
 */
function toggleAddNote() {
  isNoteAdding.value = !isNoteAdding.value;
}
</script>

<style scoped>
.setting {
  white-space: nowrap;
}
</style>
