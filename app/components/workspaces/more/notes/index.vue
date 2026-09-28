<template>
  <UiCheckbox
    style="padding: var(--s-3);"
    v-model="workspaceProgressBar"
    :full-width="true"
    :label="t('progress_bar')"
  />

  <UiCheckbox
    style="padding: var(--s-3);"
    v-if="isDesktop"
    v-model="workspaceDefaultExpanded"
    :full-width="true"
    :label="t('default_expanded')"
  />

  <UiCheckbox
    style="padding: var(--s-3);"
    v-model="workspaceDeleteWithoutConfirm"
    :full-width="true"
    :label="t('delete_without_confirm')"
  />

  <UiCheckbox
    style="padding: var(--s-3);"
    v-model="isNoteDragging"
    :full-width="true"
    :label="t('drag_mode')"
  />
</template>

<i18n
  lang="json"
  src="./index.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useI18n } from "#imports";

import type { NotesSettings } from "~~/shared/types/workspaces/settings/notes.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import useWorkspacesStore from "~/stores/workspaces/index.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";

import useNotesContentState from "../../content/notes/state.js";

import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";

const { t } = useI18n({
  useScope: "local",
});

const workspacesStore = useWorkspacesStore();
const activeWorkspace = useActiveWorkspace();
const { isDesktop } = useBreakpoints();

/**
 * Notes drag mode (whether the notes' drag handles are shown)
 *
 * @description
 * Pure UI state shared with the notes content — toggled here via the
 * checkbox, consumed by the note cards to show/hide their drag handles.
 * Never persisted: the mode belongs to the current session only and is
 * reset on workspace change
 */
const { isNoteDragging } = useNotesContentState();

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
  set: (value) => {
    patchSettings({
      progressBar: value,
    });
  },
});

/**
 * Notes workspace default-expanded setting
 *
 * @description
 * Desktop-only setting: the checkbox is rendered on desktop only, on mobile
 * and tablet the setting keeps its stored value untouched. Read from the
 * active workspace settings; every toggle is saved right away via the
 * workspaces PATCH endpoint, then the full workspace is re-fetched
 */
const workspaceDefaultExpanded = computed<boolean>({
  get: () => notesFullWorkspace.value?.settings.defaultExpanded ?? true,
  set: (value) => {
    patchSettings({
      defaultExpanded: value,
    });
  },
});

/**
 * Notes workspace delete-without-confirm setting
 *
 * @description
 * Read from the active workspace settings; every toggle is saved right away
 * via the workspaces PATCH endpoint, then the full workspace is re-fetched
 * to update the deletion behavior in the content
 */
const workspaceDeleteWithoutConfirm = computed<boolean>({
  get: () => notesFullWorkspace.value?.settings.deleteWithoutConfirm ?? false,
  set: (value) => {
    patchSettings({
      deleteWithoutConfirm: value,
    });
  },
});

/**
 * PATCH the active workspace settings with a partial update, then re-fetch
 * the full workspace
 *
 * @description
 * The PATCH settings schema is partial — only the toggled field is sent, so
 * the other settings fields are not touched on the server
 *
 * @param partial - Settings fields to update
 */
async function patchSettings(partial: Partial<NotesSettings>) {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  const result = await workspacesStore.update(workspaceId, {
    settings: partial,
  });

  if (!result.ok) {
    return;
  }

  await workspacesStore.fetchFull(workspaceId);
}
</script>
