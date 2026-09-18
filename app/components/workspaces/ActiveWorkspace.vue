<template>
  <div
    class="workspace"
    role="tabpanel"
    :aria-labelledby="workspaceTabId(activeWorkspace?.id ?? '')"
    :id="WORKSPACE_PANEL_ID"
  >
    <header>
      <h1>
        {{ activeWorkspace?.name ?? $t('workspaces.untitled') }}
      </h1>

      <div class="controls">
        <component :is="controlsComponent" />

        <UiButton
          square
          :aria-label="
            $t('workspaces.actions.delete', {
              name: activeWorkspace?.name ?? $t('workspaces.untitled'),
            })
          "
          :no-background="true"
          @click="isDeleteDialogOpen = true"
        >
          <UiIcon
            :icon="'delete'"
            :palette="'red'"
          />
        </UiButton>
      </div>
    </header>

    <p
      class="description"
      v-if="activeWorkspace?.description"
    >
      {{ activeWorkspace.description }}
    </p>

    <component :is="contentComponent" />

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
import { computed, shallowRef } from "#imports";

import {
  WORKSPACE_PANEL_ID,
  workspaceTabId,
} from "~/constants/workspaces/domIds.js";

import useWorkspacesStore from "~/stores/workspaces/index.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

import __workspaceContentComponentMap from "./content/_.ts";
import __workspaceControlsComponentMap from "./controls/_.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const workspacesStore = useWorkspacesStore();
const activeWorkspace = useActiveWorkspace();

const contentComponent = computed(() =>
  activeWorkspace.value
    ? __workspaceContentComponentMap[activeWorkspace.value.type]
    : undefined,
);

const controlsComponent = computed(() =>
  activeWorkspace.value
    ? __workspaceControlsComponentMap[activeWorkspace.value.type]
    : undefined,
);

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

  header {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-start;
    gap: var(--s-4);

    .controls {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: var(--s-3);

      width: fit-content;
    }
  }

  .description {
    color: var(--plt-neutral-text-default);
  }
}
</style>
