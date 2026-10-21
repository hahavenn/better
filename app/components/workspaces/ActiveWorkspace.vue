<template>
  <div
    class="workspace"
    role="tabpanel"
    :aria-labelledby="workspaceTabId(activeWorkspace?.id ?? '')"
    :id="WORKSPACE_PANEL_ID"
  >
    <header>
      <UiEditableField
        v-if="activeWorkspace?.name || isNameEditing"
        ref="nameFieldRef"
        v-model:save-dialog-open="isNameSaveDialogOpen"
        :entity-label="t('entities.name')"
        :is-loading="isFieldSaving"
        :value="activeWorkspace?.name ?? null"
        @save="(value) => onFieldSave('name', value)"
      >
        <h1 class="name">
          {{ activeWorkspace?.name ?? "" }}
        </h1>
      </UiEditableField>
      <h1
        class="a11y_visible"
        v-else
      >
        {{ $t("workspaces.untitled") }}
      </h1>

      <div class="controls">
        <component :is="controlsComponent" />

        <UiDropdown
          ref="moreDropdownRef"
          :align="'right'"
        >
          <template #trigger="{ open, panelId, toggle }">
            <UiButton
              aria-haspopup="true"
              data-action-log="workspace.menu.toggle"
              :aria-controls="panelId"
              :aria-expanded="open"
              :aria-label="t('actions.menu')"
              :icon="{ icon: 'more' }"
              :no-background="true"
              :no-border="isDesktop"
              :square="true"
              @click="toggle"
            />
          </template>

          <strong class="dropdown_heading">
            {{ t("sections.actions") }}
          </strong>

          <UiButton
            data-action-log="workspace.name.edit"
            :content-align="'left'"
            :icon="{ icon: activeWorkspace?.name ? 'edit' : 'add' }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="editName(); moreDropdownRef?.toggle();"
          >
            <span>
              {{
                activeWorkspace?.name
                  ? t("actions.edit_name")
                  : t("actions.add_name")
              }}
            </span>
          </UiButton>

          <UiButton
            data-action-log="workspace.description.edit"
            :content-align="'left'"
            :icon="{ icon: activeWorkspace?.description ? 'edit' : 'add' }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="editDescription(); moreDropdownRef?.toggle();"
          >
            <span>
              {{
                activeWorkspace?.description
                  ? t("actions.edit_description")
                  : t("actions.add_description")
              }}
            </span>
          </UiButton>

          <UiButton
            data-action-log="workspace.duplicate"
            :content-align="'left'"
            :icon="{ icon: 'copy' }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="duplicateWorkspace(); moreDropdownRef?.toggle();"
          >
            <span>
              {{ t("actions.duplicate") }}
            </span>
          </UiButton>

          <UiLinkButton
            data-action-log="workspace.documentation.open"
            rel="noopener noreferrer"
            target="_blank"
            :aria-label="t('documentation_go_to')"
            :content-align="'left'"
            :icon="{ icon: 'open_in_tab' }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            :title="t('documentation_go_to')"
            :to="workspaceDocumentationLink"
            @click="moreDropdownRef?.toggle()"
          >
            <span>{{ $t("documentation._") }}</span>
          </UiLinkButton>

          <UiDivider :thickness="'--s-1'" />

          <strong class="dropdown_heading">
            {{ t("sections.settings") }}
          </strong>

          <UiCheckbox
            data-action-log="workspace.pin.toggle"
            full-hover
            style="padding: var(--s-3);"
            v-model="isPinnedModel"
            :label="$t('workspaces.pin_to_list')"
            @toggle="onPinnedToggle($event); moreDropdownRef?.toggle();"
          />

          <UiCheckbox
            aria-keyshortcuts="f"
            data-action-log="workspace.fullscreen.toggle"
            full-hover
            style="padding: var(--s-3);"
            v-model="isFullscreenModel"
            :label="t('fullscreen_mode')"
            @toggle="moreDropdownRef?.toggle();"
          />

          <UiDivider :thickness="'--s-1'" />

          <component
            :is="moreComponent"
            @close="moreDropdownRef?.toggle()"
          />

          <template v-if="workspaceTimestamps">
            <UiDivider :thickness="'--s-1'" />

            <div class="workspace_timestamps">
              <p class="text_small">
                <strong>{{ t("timestamps.updated_label") }}</strong>
                <br>
                <span>{{ workspaceTimestamps.updatedAt }}</span>
              </p>
              <p class="text_small">
                <strong>{{ t("timestamps.created_label") }}</strong>
                <br>
                <span>{{ workspaceTimestamps.createdAt }}</span>
              </p>
            </div>
          </template>
        </UiDropdown>

        <UiButton
          data-action-log="workspace.delete.request"
          square
          :aria-label="
            t('actions.delete', {
              name: activeWorkspace?.name ?? $t('workspaces.untitled'),
            })
          "
          :icon="{ icon: 'delete', palette: 'red' }"
          :no-background="true"
          :no-border="isDesktop"
          @click="isDeleteDialogOpen = true"
        />
      </div>
    </header>

    <UiEditableField
      v-if="activeWorkspace?.description || isDescriptionEditing"
      ref="descriptionFieldRef"
      v-model:save-dialog-open="isDescriptionSaveDialogOpen"
      :entity-label="t('entities.description')"
      :is-loading="isFieldSaving"
      :value="activeWorkspace?.description ?? null"
      @save="(value) => onFieldSave('description', value)"
    >
      <p class="description">{{ activeWorkspace?.description }}</p>
    </UiEditableField>

    <component :is="contentComponent" />

    <UiConfirmDialog
      confirm-action-log="workspace.delete.confirm"
      type="danger"
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('delete_confirm_description', {
          name: activeWorkspace?.name ?? $t('workspaces.untitled'),
        })
      "
      :is-loading="isDeleting"
      :title="t('delete_confirm_title')"
      @confirm="onDeleteConfirm"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./ActiveWorkspace.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  useEventListener,
  useI18n,
  useTemplateRef,
  watch,
} from "#imports";

import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces/core.js";

import LINKS from "~/constants/app/links.ts";
import {
  WORKSPACE_PANEL_ID,
  workspaceTabId,
} from "~/constants/workspaces/domIds.js";

import formatTimestamp from "~/utils/date/formatTimestamp.ts";

import useActiveWorkspaceStore from "~/stores/workspaces/active.ts";
import useWorkspacesStore from "~/stores/workspaces/index.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useToast from "~/composables/useToast.ts";

import __workspaceContentComponentMap from "./content/_.ts";
import __workspaceControlsComponentMap from "./controls/_.ts";
import __workspaceMoreComponentMap from "./more/_.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";

const workspacesStore = useWorkspacesStore();
const activeWorkspaceStore = useActiveWorkspaceStore();
const activeWorkspace = useActiveWorkspace();
const containerLoading = useContainerLoading();
const { isDesktop } = useBreakpoints();
const { locale, t } = useI18n({
  useScope: "local",
});
const toast = useToast();

/**
 * Format a workspace timestamp as a localized metadata value.
 *
 * @param timestamp - Workspace ISO timestamp
 * @return Localized date/time and relative age
 */
function __formatWorkspaceTimestamp(timestamp: string): string {
  const formatted = formatTimestamp(timestamp, {
    locale: locale.value,
    relativeLabels: {
      monthAgo: t("timestamps.relative.month_ago"),
      today: t("timestamps.relative.today"),
      yearAgo: t("timestamps.relative.year_ago"),
      yesterday: t("timestamps.relative.yesterday"),
    },
  });
  const messageKey = formatted.relative
    ? "timestamps.value"
    : "timestamps.value_without_relative";

  return t(messageKey, {
    date: formatted.date,
    relative: formatted.relative ?? "",
    time: formatted.time,
  });
}

const workspaceTimestamps = computed(() =>
  activeWorkspace.value
    ? {
        createdAt: __formatWorkspaceTimestamp(activeWorkspace.value.createdAt),
        updatedAt: __formatWorkspaceTimestamp(activeWorkspace.value.updatedAt),
      }
    : null,
);

const workspaceDocumentationLink = computed(() =>
  activeWorkspace.value
    ? `${LINKS.DOCUMENTATION}entities/workspaces/${activeWorkspace.value.type}/forUsers.html`
    : LINKS.DOCUMENTATION,
);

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

const nameFieldRef =
  useTemplateRef<InstanceType<typeof UiEditableField>>("nameFieldRef");
const descriptionFieldRef = useTemplateRef<
  InstanceType<typeof UiEditableField>
>("descriptionFieldRef");

const moreDropdownRef =
  useTemplateRef<InstanceType<typeof UiDropdown>>("moreDropdownRef");

/**
 * Keep the fields rendered while their edit mode is requested from the
 * "more" dropdown, even before they have a value
 */
const isNameEditing = shallowRef(false);
const isDescriptionEditing = shallowRef(false);

/**
 * Visibility of the fields' save confirmation dialogs
 *
 * @description
 * The dialogs are owned by this component: a confirmed save only emits `save`
 * from `UiEditableField`, and the dialog is closed here once the request is
 * finished (see `onFieldSave`)
 */
const isNameSaveDialogOpen = shallowRef(false);
const isDescriptionSaveDialogOpen = shallowRef(false);

/**
 * Whether the workspace name / description save request is in flight
 *
 * @description
 * The save dialogs are modal, so only one field can be saving at a time —
 * a single flag drives the loader of both
 */
const isFieldSaving = shallowRef(false);

/**
 * Render the name field (if not rendered yet) and start its edit mode
 *
 * @description
 * The flag makes the field render even without a name; `nextTick` waits for
 * the render, so the exposed `startEditing` is callable on the field
 */
async function editName() {
  isNameEditing.value = true;

  await nextTick();
  nameFieldRef.value?.startEditing();
}

/**
 * Render the description field (if not rendered yet) and start its edit mode
 *
 * @description
 * The flag makes the field render even without a description; `nextTick`
 * waits for the render, so the exposed `startEditing` is callable on the
 * field
 */
async function editDescription() {
  isDescriptionEditing.value = true;

  await nextTick();
  descriptionFieldRef.value?.startEditing();
}

watch(
  () => activeWorkspace.value?.id,
  () => {
    // The edit flags belong to the previous workspace — reset them
    isNameEditing.value = false;
    isDescriptionEditing.value = false;

    // The fullscreen mode belongs to the previous workspace — leave it
    isFullscreenModel.value = false;
  },
);

const isDeleteDialogOpen = shallowRef(false);
/**
 * Whether the workspace deletion request is in flight
 *
 * @description
 * Puts the delete dialog into the loading state (loader on the confirm button,
 * closing blocked) and blocks repeated confirmations until the delete +
 * refetch round trip is finished
 */
const isDeleting = shallowRef(false);

/**
 * Is the active workspace pinned to the top of the workspaces list
 */
const isPinned = computed(
  () => activeWorkspace.value?.baseSettings.pinned ?? false,
);

/**
 * Checkbox model mirroring the active workspace pinning
 *
 * @description
 * The checkbox toggles the value itself, so the model only needs to follow
 * the store data (successful updates refresh it via `fetch` / `fetchFull`)
 */
const isPinnedModel = shallowRef(isPinned.value);
watch(isPinned, (pinned) => {
  isPinnedModel.value = pinned;
});

/**
 * Save the pinning toggled by the checkbox and refresh the workspaces data
 *
 * @description
 * The checkbox has already flipped its model; the new value is saved via
 * the workspaces PATCH endpoint. `fetch` also updates the active workspace
 * (the list carries the base settings), `fetchFull` refreshes the full
 * workspace data. On failure the model is restored to the stored state
 *
 * @param pinned - pinning value selected by the user
 */
async function onPinnedToggle(pinned: boolean) {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await workspacesStore.update(workspaceId, {
      baseSettings: {
        pinned,
      },
    });
    if (!result.ok) {
      isPinnedModel.value = isPinned.value;
      return;
    }

    await workspacesStore.fetch(undefined, {
      onError: "warning",
    });
    await workspacesStore.fetchFull(workspaceId, {
      onError: "warning",
    });
  });
}

/**
 * Fullscreen mode of the active workspace
 *
 * @description
 * Pure UI state of the current session, never persisted anywhere (neither
 * on the server nor in local / session storage). The mode belongs to the
 * active workspace only and is reset on its change. The watcher below
 * applies it as a class on `document.body` — the hidden elements (the app
 * header and the workspaces tab bar) are styled by global CSS rules
 */
const isFullscreenModel = shallowRef(false);

watch(isFullscreenModel, (fullscreen) => {
  document.body.classList.toggle("fullscreen-mode", fullscreen);
});

// The mode must not outlive the component — remove the class on unmount
onBeforeUnmount(() => {
  document.body.classList.remove("fullscreen-mode");
});

/**
 * Open the delete dialog on the Delete key press, toggle the fullscreen mode
 * on the `F` key press, leave the fullscreen mode on the Escape key press
 *
 * @description
 * The `F` key is matched by `event.code` (`KeyF`), so it works in any keyboard
 * layout. Ignored while the delete dialog is open (its own Esc handling takes
 * precedence), when a modifier key is held or when the key is pressed inside
 * an editable field (typing must not trigger the actions)
 *
 * @param event - Keydown event on the document
 */
function onKeydown(event: KeyboardEvent) {
  const isFullscreenKey = event.code === "KeyF";

  if (
    (event.key !== "Delete" && event.key !== "Escape" && !isFullscreenKey) ||
    isDeleteDialogOpen.value ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.shiftKey ||
    !(event.target instanceof HTMLElement) ||
    event.target.isContentEditable ||
    event.target.closest("input, textarea") !== null
  ) {
    return;
  }

  if (event.key === "Delete") {
    isDeleteDialogOpen.value = true;
    return;
  }

  if (isFullscreenKey) {
    isFullscreenModel.value = !isFullscreenModel.value;
    return;
  }

  isFullscreenModel.value = false;
}
useEventListener(document, "keydown", onKeydown);

/**
 * Duplicate the active workspace, activate the copy and refresh its data
 *
 * @description
 * The copy repeats the original fully (name, description, settings, notes
 * with their values), but is never pinned. The created id is activated
 * explicitly because refreshing the list preserves the previous active id
 * while that workspace still exists. Activation happens after the list
 * refresh; the registered workspace content reacts to the new active id and
 * loads the copy's full data through its normal lifecycle.
 *
 * The duplicate and list-refresh round trip runs inside
 * `containerLoading.track`, so the workspace area shows the updating outline
 * while it is in flight (and its content is blocked from interaction)
 */
async function duplicateWorkspace() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await workspacesStore.duplicate(workspaceId);
    if (!result.ok) {
      return;
    }

    toast.show({
      description: t("duplicate_success"),
      type: "success",
    });

    await workspacesStore.fetch(undefined, {
      onError: "warning",
    });

    activeWorkspaceStore.setActive(result.data.id);
  });
}

/**
 * Update the workspace name / description and refresh the workspaces data
 *
 * @description
 * An empty value clears the field (`null`). `fetch` also updates the active
 * workspace, so no manual focus / activation handling is needed here.
 *
 * The save confirmation dialog is closed only on success: on failure it stays
 * open with the edited text (and the field stays in the edit mode), so the
 * user can retry the save instead of losing the entered value
 *
 * @param entity - Field of the workspace to update
 * @param value - New (already trimmed) field value
 */
async function onFieldSave(entity: "name" | "description", value: string) {
  const workspaceId = activeWorkspace.value?.id;
  const isDialogOpen =
    entity === "name" ? isNameSaveDialogOpen : isDescriptionSaveDialogOpen;

  if (workspaceId && !isFieldSaving.value) {
    isFieldSaving.value = true;

    const toUpdate: WorkspaceDataToUpdate =
      entity === "name"
        ? {
            name: value.length > 0 ? value : null,
          }
        : {
            description: value.length > 0 ? value : null,
          };

    let isSaved = false;

    await containerLoading.track(async () => {
      const result = await workspacesStore.update(workspaceId, toUpdate);
      if (!result.ok) {
        return;
      }

      isSaved = true;

      await workspacesStore.fetch(undefined, {
        onError: "warning",
      });
      await workspacesStore.fetchFull(workspaceId, {
        onError: "warning",
      });
    });

    isFieldSaving.value = false;

    // Keep the dialog open (and the field in the edit mode) for a retry
    if (!isSaved) {
      return;
    }
  }

  isDialogOpen.value = false;

  // The edit mode is resolved — the field no longer needs the edit flag
  if (entity === "name") {
    isNameEditing.value = false;
  } else {
    isDescriptionEditing.value = false;
  }
}

/**
 * Delete the active workspace and refresh the workspaces list
 *
 * @description
 * `fetch` also updates the active workspace, so no manual focus / activation
 * handling is needed here. The dialog stays open with the loader until the
 * round trip is finished, so a repeated confirmation cannot start a second
 * deletion. On failure it stays open, so the user can retry the deletion
 */
async function onDeleteConfirm() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId || isDeleting.value) {
    return;
  }

  isDeleting.value = true;

  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await workspacesStore.remove(workspaceId);
    if (!result.ok) {
      return;
    }

    isDeleted = true;

    toast.show({
      description: t("delete_success"),
      type: "success",
    });

    await workspacesStore.fetch(undefined, {
      onError: "warning",
    });
  });

  isDeleting.value = false;

  // Keep the dialog open so the user can retry the deletion
  if (!isDeleted) {
    return;
  }

  isDeleteDialogOpen.value = false;
  await nextTick();
  if (activeWorkspace.value) {
    document.getElementById(workspaceTabId(activeWorkspace.value.id))?.focus();
  }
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

      margin-left: auto;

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

  .dropdown_heading {
    padding: var(--s-3);
  }

  .workspace_timestamps {
    display: flex;
    flex-direction: column;
    gap: var(--s-5);

    padding: var(--s-3);
    color: var(--plt-neutral-text-default);

    p {
      overflow-wrap: break-word;
    }
  }
}
</style>
