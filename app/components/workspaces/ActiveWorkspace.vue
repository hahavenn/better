<template>
  <div
    class="workspace"
    role="tabpanel"
    :aria-labelledby="workspaceTabId(activeWorkspace?.id ?? '')"
    :id="WORKSPACE_PANEL_ID"
  >
    <header class="header">
      <UiButton
        square
        v-if="activeWorkspace"
        :aria-label="
          $t('workspaces.actions.delete', {
            name: activeWorkspace.name ?? $t('workspaces.untitled'),
          })
        "
        :no-background="true"
        @click="isDeleteDialogOpen = true"
      >
        <UiIcon
          :icon="'delete'"
          :palette="'red'"
          :scale="1.25"
        />
      </UiButton>
    </header>

    {{ activeWorkspace?.id }}

    <UiConfirmDialog
      danger
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        $t('workspaces.delete_confirm_description', {
          name: activeWorkspace?.name ?? $t('workspaces.untitled'),
        })
      "
      :title="$t('workspaces.delete_confirm_title')"
      @confirm="onDeleteConfirm"
    />
  </div>
</template>

<script
  lang="ts"
  setup
>
import { shallowRef } from "#imports";

import {
  WORKSPACE_PANEL_ID,
  workspaceTabId,
} from "~/constants/workspaces/domIds.js";

import useWorkspacesStore from "~/stores/workspaces/index.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const workspacesStore = useWorkspacesStore();
const activeWorkspace = useActiveWorkspace();

const isDeleteDialogOpen = shallowRef(false);

/**
 * Delete the active workspace and refresh the workspaces list
 *
 * @description
 * `fetch` also updates the active workspace, so no manual focus / activation
 * handling is needed here
 */
async function onDeleteConfirm() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await workspacesStore.remove(workspaceId);
  await workspacesStore.fetch();

  isDeleteDialogOpen.value = false;
}
</script>

<style scoped>
.workspace {
  display: flex;
  flex-direction: column;
  gap: var(--s-6);
}

.header {
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
}
</style>
