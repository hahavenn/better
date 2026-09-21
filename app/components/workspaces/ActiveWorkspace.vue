<template>
  <div
    class="workspace"
    role="tabpanel"
    :aria-labelledby="workspaceTabId(activeWorkspace?.id ?? '')"
    :id="WORKSPACE_PANEL_ID"
  >
    <header>
      <UiEditableField
        v-if="activeWorkspace?.name"
        :entity-label="$t('workspaces.entities.name')"
        :value="activeWorkspace.name"
        @save="(value) => onFieldSave('name', value)"
      >
        <h1 class="name">{{ activeWorkspace.name }}</h1>
      </UiEditableField>

      <div class="controls">
        <component :is="controlsComponent" />

        <UiDropdown
          :align="'right'"
          :outside-close="true"
        >
          <!-- biome-ignore lint/correctness/noUndeclaredVariables: destructured slot props are valid Vue template syntax — Biome false positive, https://github.com/biomejs/biome/issues/11867 -->
          <template #trigger="{ open, toggle }">
            <!-- biome-ignore lint/correctness/noUndeclaredVariables: destructured slot props are valid Vue template syntax — Biome false positive, https://github.com/biomejs/biome/issues/11867 -->
            <UiButton
              :aria-expanded="open"
              :aria-label="$t('workspaces.actions.menu')"
              :no-background="true"
              :square="true"
              @click="toggle"
            >
              <UiIcon :icon="'more'" />
            </UiButton>
          </template>

          <component :is="moreComponent" />
        </UiDropdown>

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

    <UiEditableField
      v-if="activeWorkspace?.description"
      :entity-label="$t('workspaces.entities.description')"
      :value="activeWorkspace.description"
      @save="(value) => onFieldSave('description', value)"
    >
      <p class="description">{{ activeWorkspace.description }}</p>
    </UiEditableField>

    <component :is="contentComponent" />

    <UiConfirmDialog
      type="danger"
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
import { computed, shallowRef, useEventListener } from "#imports";

import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces/core.js";

import {
  WORKSPACE_PANEL_ID,
  workspaceTabId,
} from "~/constants/workspaces/domIds.js";

import useWorkspacesStore from "~/stores/workspaces/index.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

import __workspaceContentComponentMap from "./content/_.ts";
import __workspaceControlsComponentMap from "./controls/_.ts";
import __workspaceMoreComponentMap from "./more/_.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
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

const moreComponent = computed(() =>
  activeWorkspace.value
    ? __workspaceMoreComponentMap[activeWorkspace.value.type]
    : undefined,
);

const isDeleteDialogOpen = shallowRef(false);

/**
 * Open the delete dialog on the Delete key press
 *
 * @description
 * Ignored while the dialog is already open, when a modifier key is held or
 * when the key is pressed inside an editable field (typing must not trigger
 * the dialog)
 *
 * @param event - Keydown event on the document
 */
function onKeydown(event: KeyboardEvent) {
  if (
    event.key !== "Delete" ||
    isDeleteDialogOpen.value ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    !(event.target instanceof HTMLElement) ||
    event.target.isContentEditable ||
    event.target.closest("input, textarea") !== null
  ) {
    return;
  }

  isDeleteDialogOpen.value = true;
}
useEventListener(document, "keydown", onKeydown);

/**
 * Update the workspace name / description and refresh the workspaces data
 *
 * @description
 * An empty value clears the field (`null`). `fetch` also updates the active
 * workspace, so no manual focus / activation handling is needed here
 *
 * @param entity - Field of the workspace to update
 * @param value - New (already trimmed) field value
 */
async function onFieldSave(entity: "name" | "description", value: string) {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  const toUpdate: WorkspaceDataToUpdate =
    entity === "name"
      ? {
          name: value.length > 0 ? value : null,
        }
      : {
          description: value.length > 0 ? value : null,
        };

  await workspacesStore.update(workspaceId, toUpdate);
  await workspacesStore.fetch();
  await workspacesStore.fetchFull(workspaceId);
}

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

  .name {
    overflow-wrap: break-word;
    cursor: text;
  }

  .description {
    color: var(--plt-neutral-text-default);
    overflow-wrap: break-word;
    cursor: text;
  }
}
</style>
