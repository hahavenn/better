<template>
  <div
    class="space"
    role="tabpanel"
    :aria-labelledby="spaceTabId(activeSpace?.id ?? '')"
    :id="SPACE_PANEL_ID"
  >
    <header>
      <UiEditableField
        data-action-log="space.name.edit"
        v-if="activeSpace"
        ref="nameFieldRef"
        :aria-label="activeSpace.name ? undefined : $t('spaces.untitled')"
        :entity-label="t('entities.name')"
        :is-loading="isFieldSaving"
        :value="activeSpace?.name ?? null"
        @save="(value) => onFieldSave('name', value)"
      >
        <h1 class="name">
          {{ activeSpace?.name ?? "" }}
        </h1>
      </UiEditableField>

      <div class="controls">
        <UiButton
          data-action-log="space.fullscreen.exit"
          v-if="isFullscreenModel"
          :aria-label="t('actions.exit_fullscreen')"
          :icon="{
            icon: 'fullscreen_exit',
          }"
          :no-background="true"
          :square="!isDesktop"
          :title="t('actions.exit_fullscreen')"
          @click="exitFullscreen"
        >
          <span v-if="isDesktop">
            {{ t("actions.exit_fullscreen") }}
          </span>
        </UiButton>

        <span
          class="archive_tag text_small"
          v-if="activeSpace?.archivedAt"
          :title="isMobile ? t('archived') : undefined"
        >
          <UiIcon
            icon="archive"
            on-fill
            :scale="0.75"
          />
          <span
            :class="{
              a11y_visible: isMobile,
            }"
            >{{
              t("archived")
            }}</span
          >
        </span>

        <component :is="controlsComponent" />

        <UiDropdown
          ref="moreDropdownRef"
          :align="'right'"
        >
          <template #trigger="{ open, panelId, toggle }">
            <UiButton
              aria-haspopup="true"
              data-action-log="space.menu.toggle"
              ref="spaceMenuButtonRef"
              :aria-controls="panelId"
              :aria-expanded="open"
              :aria-label="t('actions.menu')"
              :data-tutorial-target="SPACE_TUTORIAL_TARGETS.MENU"
              :icon="{
                icon: 'more',
              }"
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
            data-action-log="space.name.edit"
            :content-align="'left'"
            :icon="{
              icon: activeSpace?.name ? 'edit' : 'add',
            }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="
              editName();
              moreDropdownRef?.toggle();
            "
          >
            <span>
              {{
                activeSpace?.name
                  ? t("actions.edit_name")
                  : t("actions.add_name")
              }}
            </span>
          </UiButton>

          <UiButton
            data-action-log="space.description.edit"
            :content-align="'left'"
            :icon="{
              icon: activeSpace?.description ? 'edit' : 'add',
            }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="
              editDescription();
              moreDropdownRef?.toggle();
            "
          >
            <span>
              {{
                activeSpace?.description
                  ? t("actions.edit_description")
                  : t("actions.add_description")
              }}
            </span>
          </UiButton>

          <UiButton
            data-action-log="space.duplicate"
            v-if="isDuplicationSupported"
            :content-align="'left'"
            :icon="{
              icon: 'copy',
            }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="
              duplicateSpace();
              moreDropdownRef?.toggle();
            "
          >
            <span>
              {{ t("actions.duplicate") }}
            </span>
          </UiButton>

          <UiLinkButton
            data-action-log="space.documentation.open"
            rel="noopener noreferrer"
            target="_blank"
            :aria-label="t('documentation_go_to')"
            :content-align="'left'"
            :icon="{
              icon: 'open_in_tab',
            }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            :title="t('documentation_go_to')"
            :to="spaceDocumentationLink"
            @click="moreDropdownRef?.toggle()"
          >
            <span>{{ $t("documentation._") }}</span>
          </UiLinkButton>

          <UiButton
            data-action-log="space.tutorial.start"
            v-if="isTutorialAvailable"
            :content-align="'left'"
            :icon="{
              icon: 'info',
            }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="startTutorial"
          >
            <span>{{ t("actions.start_tutorial") }}</span>
          </UiButton>

          <UiButton
            content-align="left"
            no-background
            no-border
            size="--s-13"
            :data-action-log="
              activeSpace?.archivedAt ? 'space.restore' : 'space.archive'
            "
            :icon="{
              icon: activeSpace?.archivedAt ? 'unarchive' : 'archive',
            }"
            :is-loading="isChangingArchive"
            @click="
              moreDropdownRef?.toggle();
              changeArchive();
            "
          >
            <span>{{
              activeSpace?.archivedAt
                ? t("actions.restore")
                : t("actions.archive")
            }}</span>
          </UiButton>

          <UiButton
            data-action-log="space.delete.request"
            palette="red"
            :content-align="'left'"
            :icon="{
              icon: 'delete',
              fixedState: true,
              palette: 'red',
              state: 'active',
            }"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            :use-thematic-palette="false"
            @click="requestDeletionFromMenu"
          >
            <span>{{ t("actions.delete_space") }}</span>
          </UiButton>

          <UiDivider :thickness="'--s-1'" />

          <strong class="dropdown_heading">
            {{ t("sections.settings") }}
          </strong>

          <UiCheckbox
            data-action-log="space.pin.toggle"
            full-hover
            no-background
            v-if="!activeSpace?.archivedAt"
            v-model="isPinnedModel"
            :label="$t('spaces.pin_to_list')"
            @toggle="
              onPinnedToggle($event);
              moreDropdownRef?.toggle();
            "
          />

          <UiCheckbox
            full-hover
            no-background
            v-model="isDeletionProtectedModel"
            :disabled="isDeletionProtectionUpdating"
            :label="$t('spaces.delete_requires_password')"
            @toggle="
              onDeletionProtectionToggle($event);
              moreDropdownRef?.toggle();
            "
          />

          <UiCheckbox
            aria-keyshortcuts="f"
            data-action-log="space.fullscreen.toggle"
            full-hover
            no-background
            v-model="isFullscreenModel"
            :label="t('fullscreen_mode')"
            @toggle="moreDropdownRef?.toggle()"
          />

          <UiDivider :thickness="'--s-1'" />

          <component
            :is="moreComponent"
            @close="moreDropdownRef?.toggle()"
          />

          <template v-if="activeSpace">
            <UiDivider :thickness="'--s-1'" />

            <div class="space_timestamps">
              <component
                :is="__spaceInformationComponentMap[activeSpace.type]"
              />
              <p class="text_small">
                <strong>{{ t("timestamps.updated_label") }}</strong>
                <br>
                <DateTimeDisplay
                  relative
                  :value="activeSpace.updatedAt"
                />
              </p>
              <p class="text_small">
                <strong>{{ t("timestamps.created_label") }}</strong>
                <br>
                <DateTimeDisplay
                  relative
                  :value="activeSpace.createdAt"
                />
              </p>
              <p
                class="text_small"
                v-if="activeSpace.archivedAt"
              >
                <strong>{{ t("timestamps.archived_label") }}</strong>
                <br>
                <DateTimeDisplay
                  relative
                  :value="activeSpace.archivedAt"
                />
              </p>
            </div>
          </template>
        </UiDropdown>

        <UiButton
          data-action-log="space.delete.request"
          palette="red"
          square
          v-if="!isMobile"
          :aria-label="
            t('actions.delete', {
              name: activeSpace?.name ?? $t('spaces.untitled'),
            })
          "
          :icon="{
            icon: 'delete',
            fixedState: true,
            palette: 'red',
            state: 'active',
          }"
          :no-background="true"
          :no-border="isDesktop"
          :use-thematic-palette="false"
          @click="isDeleteDialogOpen = true"
        />
      </div>
    </header>

    <UiEditableField
      v-if="activeSpace?.description || isDescriptionEditing"
      ref="descriptionFieldRef"
      :entity-label="t('entities.description')"
      :is-loading="isFieldSaving"
      :value="activeSpace?.description ?? null"
      @save="(value) => onFieldSave('description', value)"
    >
      <p class="description">{{ activeSpace?.description }}</p>
    </UiEditableField>

    <component :is="contentComponent" />

    <SpaceTutorial
      v-if="isTutorialAvailable"
      ref="spaceTutorialRef"
    />

    <UiConfirmDialog
      confirm-action-log="space.delete.confirm"
      type="danger"
      v-if="!isDeletionProtected"
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('delete_confirm_description', {
          name: activeSpace?.name ?? $t('spaces.untitled'),
        })
      "
      :is-loading="isDeleting"
      :title="t('delete_confirm_title')"
      @confirm="onDeleteConfirm"
    />

    <CurrentPasswordConfirmDialog
      confirm-action-log="space.delete.confirm"
      danger
      v-else
      v-model="isDeleteDialogOpen"
      :confirm-label="$t('action.delete')"
      :description="
        t('delete_protected_description', {
          name: activeSpace?.name ?? $t('spaces.untitled'),
        })
      "
      :error="deletionPasswordError"
      :is-loading="isDeleting"
      :title="t('delete_confirm_title')"
      @cancel="deletionPasswordError = null"
      @change="deletionPasswordError = null"
      @confirmed="onDeleteConfirm"
    />

    <CurrentPasswordConfirmDialog
      v-model="isDisableProtectionDialogOpen"
      :confirm-label="t('deletion_protection.disable_confirm')"
      :description="t('deletion_protection.disable_description')"
      :error="deletionProtectionPasswordError"
      :is-loading="isDeletionProtectionUpdating"
      :title="t('deletion_protection.disable_title')"
      @cancel="deletionProtectionPasswordError = null"
      @change="deletionProtectionPasswordError = null"
      @confirmed="disableDeletionProtection"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./ActiveSpace.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  provide,
  shallowRef,
  useEventListener,
  useI18n,
  useTemplateRef,
  watch,
} from "#imports";

import type { SelectionActionsDeleteAction } from "~/components/shared/SelectionActions/types.js";
import type { SpaceDataToUpdate } from "~~/shared/types/spaces/core.js";
import type { ActiveSpaceDeleteAction } from "./types.js";

import LINKS from "~/constants/app/links.ts";
import { SPACE_PANEL_ID, spaceTabId } from "~/constants/spaces/domIds.js";
import { SPACE_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/_.js";
import { SPACE_TYPE_CAPABILITIES } from "~~/shared/constants/spaces/capabilities.js";

import resolveErrorToast from "~/utils/fetch/resolveErrorToast.js";

import useActiveSpaceStore from "~/stores/spaces/active.ts";
import useSpacesStore from "~/stores/spaces/index.ts";
import useSpacesOrderStore from "~/stores/spaces/order.js";

import useActiveSpace from "~/composables/useActiveSpace.ts";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useToast from "~/composables/useToast.ts";

import { SelectionActionsDeleteActionRegistrationKey } from "~/components/shared/SelectionActions/provideInject.js";
import __spaceContentComponentMap from "./content/_.ts";
import __spaceControlsComponentMap from "./controls/_.ts";
import __spaceInformationComponentMap from "./information/_.js";
import __spaceMoreComponentMap from "./more/_.ts";
import { ActiveSpaceDeleteActionRegistrationKey } from "./provideInject.js";
import __spaceTutorialComponentMap from "./tutorial/_.js";
import { SpaceTutorialEventChannelKey } from "./tutorial/provideInject.js";

import DateTimeDisplay from "~/components/shared/DateTimeDisplay/DateTimeDisplay.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import CurrentPasswordConfirmDialog from "~/components/user/CurrentPasswordConfirmDialog.vue";
import SpaceTutorial from "./tutorial/SpaceTutorial.vue";

const spacesStore = useSpacesStore();
const activeSpaceStore = useActiveSpaceStore();
const activeSpace = useActiveSpace();
const containerLoading = useContainerLoading();
const { isDesktop, isMobile } = useBreakpoints();
const { t } = useI18n({
  useScope: "local",
});
const { t: tGlobal } = useI18n({
  useScope: "global",
});
const toast = useToast();
const orderStore = useSpacesOrderStore();
const isChangingArchive = shallowRef(false);

/**
 * Select a neighbor after archiving, or restore in place.
 */
async function changeArchive() {
  const space = activeSpace.value;
  if (!space || isChangingArchive.value) {
    return;
  }

  const id = space.id;
  const archivedAt = space.archivedAt ? null : new Date().toISOString();
  const visibleIds = new Set(
    spacesStore.unarchivedSpaces.map((item) => item.id),
  );
  const tabs = [
    ...orderStore.order.pinned,
    ...orderStore.order.regular,
  ].filter((tab) => visibleIds.has(tab));
  const index = tabs.indexOf(id);
  const neighbor = tabs[index + 1] ?? tabs[index - 1];

  isChangingArchive.value = true;
  try {
    const changed = await containerLoading.track(() =>
      spacesStore.setArchive(id, archivedAt, neighbor),
    );
    if (!changed) {
      return;
    }

    if (archivedAt) {
      toast.show({
        description: t("archive_success"),
        type: "success",
      });
    }

    await nextTick();
    if (activeSpace.value) {
      document.getElementById(spaceTabId(activeSpace.value.id))?.focus();
    }
  } finally {
    isChangingArchive.value = false;
  }
}

const activeSpaceDeleteActions = new Set<ActiveSpaceDeleteAction>();
const selectionDeleteActions = new Set<SelectionActionsDeleteAction>();
const tutorialEventListeners = new Set<(event: string) => void>();

provide(ActiveSpaceDeleteActionRegistrationKey, (deleteAction) => {
  activeSpaceDeleteActions.add(deleteAction);

  return () => {
    activeSpaceDeleteActions.delete(deleteAction);
  };
});

provide(SelectionActionsDeleteActionRegistrationKey, (deleteAction) => {
  selectionDeleteActions.add(deleteAction);

  return () => {
    selectionDeleteActions.delete(deleteAction);
  };
});

provide(SpaceTutorialEventChannelKey, {
  emit(event) {
    for (const listener of tutorialEventListeners) {
      listener(event);
    }
  },
  subscribe(listener) {
    tutorialEventListeners.add(listener);

    return () => {
      tutorialEventListeners.delete(listener);
    };
  },
});

const spaceDocumentationLink = computed(() =>
  activeSpace.value
    ? `${LINKS.DOCUMENTATION}entities/spaces/${activeSpace.value.type}/forUsers.html`
    : LINKS.DOCUMENTATION,
);

const isDuplicationSupported = computed(
  () =>
    activeSpace.value !== null &&
    SPACE_TYPE_CAPABILITIES[activeSpace.value.type].duplicate,
);

const contentComponent = computed(() =>
  activeSpace.value
    ? __spaceContentComponentMap[activeSpace.value.type]
    : undefined,
);

const controlsComponent = computed(() =>
  activeSpace.value
    ? __spaceControlsComponentMap[activeSpace.value.type]
    : undefined,
);

const moreComponent = computed(() =>
  activeSpace.value
    ? __spaceMoreComponentMap[activeSpace.value.type]
    : undefined,
);

const isTutorialAvailable = computed(() => {
  const spaceType = activeSpace.value?.type;
  return spaceType
    ? __spaceTutorialComponentMap[spaceType] !== undefined
    : false;
});

const nameFieldRef =
  useTemplateRef<InstanceType<typeof UiEditableField>>("nameFieldRef");
const descriptionFieldRef = useTemplateRef<
  InstanceType<typeof UiEditableField>
>("descriptionFieldRef");

const moreDropdownRef =
  useTemplateRef<InstanceType<typeof UiDropdown>>("moreDropdownRef");
const spaceMenuButtonRef =
  useTemplateRef<InstanceType<typeof UiButton>>("spaceMenuButtonRef");
const spaceTutorialRef =
  useTemplateRef<InstanceType<typeof SpaceTutorial>>("spaceTutorialRef");

/**
 * Close the space menu and start the registered tutorial for the active type
 */
async function startTutorial() {
  moreDropdownRef.value?.toggle();
  await nextTick();
  await spaceTutorialRef.value?.startTutorial();
}

/**
 * Keep an empty description rendered when editing starts from the menu.
 */
const isDescriptionEditing = shallowRef(false);

/**
 * Block repeated field saves while the container reports the pending request.
 */
const isFieldSaving = shallowRef(false);

/**
 * Focus the existing name editor from the menu, including when it is empty.
 */
function editName() {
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
  () => activeSpace.value?.id,
  () => {
    // The description edit flag belongs to the previous space — reset it.
    isDescriptionEditing.value = false;

    // The fullscreen mode belongs to the previous space — leave it
    isFullscreenModel.value = false;
  },
);

const isDeleteDialogOpen = shallowRef(false);
const deletionPasswordError = shallowRef<string | null>(null);

/**
 * Whether the space deletion request is in flight
 *
 * @description
 * Puts the delete dialog into the loading state (loader on the confirm button,
 * closing blocked) and blocks repeated confirmations until the delete +
 * refetch round trip is finished
 */
const isDeleting = shallowRef(false);

/**
 * Open the existing space deletion confirmation from its actions menu.
 *
 * @description
 * Move focus to the persistent menu trigger before the menu item disappears,
 * giving the confirmation dialog a stable focus target to restore on cancel.
 */
function requestDeletionFromMenu() {
  moreDropdownRef.value?.toggle();
  spaceMenuButtonRef.value?.focus();
  isDeleteDialogOpen.value = true;
}

/**
 * Is the active space pinned to the top of the spaces list
 */
const isPinned = computed(
  () => activeSpace.value?.baseSettings.pinned ?? false,
);

/**
 * Checkbox model mirroring the active space pinning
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
 * Save the pinning toggled by the checkbox and refresh the spaces data
 *
 * @description
 * The checkbox has already flipped its model; the new value is saved via
 * the spaces PATCH endpoint. `fetch` also updates the active space
 * (the list carries the base settings), `fetchFull` refreshes the full
 * space data. On failure the model is restored to the stored state
 *
 * @param pinned - pinning value selected by the user
 */
async function onPinnedToggle(pinned: boolean) {
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await spacesStore.update(spaceId, {
      baseSettings: {
        pinned,
      },
    });
    if (!result.ok) {
      isPinnedModel.value = isPinned.value;
      return;
    }

    await spacesStore.fetch(undefined, {
      onError: "warning",
    });
    await spacesStore.fetchFull(spaceId, {
      onError: "warning",
    });
  });
}

/**
 * Whether the active space requires a password before deletion
 */
const isDeletionProtected = computed(
  () => activeSpace.value?.baseSettings.deleteRequiresPassword ?? false,
);

/**
 * Checkbox model mirroring the authoritative deletion-protection state
 */
const isDeletionProtectedModel = shallowRef(isDeletionProtected.value);

watch(isDeletionProtected, (protectedFromDeletion) => {
  isDeletionProtectedModel.value = protectedFromDeletion;
});

const isDisableProtectionDialogOpen = shallowRef(false);
const isDeletionProtectionUpdating = shallowRef(false);
const deletionProtectionPasswordError = shallowRef<string | null>(null);

/**
 * Show an inline password error for credential failures and a regular toast
 * for other request errors.
 *
 * @param code - HTTP-like error code returned by `safeFetch`
 * @param target - Password error state of the active dialog
 */
function __handlePasswordActionError(
  code: number,
  target: {
    value: string | null;
  },
) {
  if (code === 401) {
    return;
  }

  if (code === 403) {
    target.value = tGlobal("user.errors.incorrect_current_password");
    return;
  }

  if (code === 409) {
    target.value = t("errors.credentials_changed");
    return;
  }

  const toastContent = resolveErrorToast(undefined, code);
  if (toastContent) {
    toast.show({
      description: tGlobal(toastContent.messageKey),
      type: toastContent.type,
    });
  }
}

/**
 * Enable protection immediately or request the current password before
 * disabling it.
 *
 * @param enabled - State selected by the user
 */
async function onDeletionProtectionToggle(enabled: boolean) {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isDeletionProtectionUpdating.value) {
    isDeletionProtectedModel.value = isDeletionProtected.value;
    return;
  }

  if (!enabled) {
    // The checkbox changes its model before emitting. Keep the authoritative
    // protected state until the password-confirmed request succeeds.
    isDeletionProtectedModel.value = true;
    isDisableProtectionDialogOpen.value = true;
    return;
  }

  isDeletionProtectionUpdating.value = true;
  await containerLoading.track(async () => {
    const result = await spacesStore.updateDeletionProtection(spaceId, {
      enabled: true,
    });
    if (!result.ok) {
      isDeletionProtectedModel.value = isDeletionProtected.value;
      return;
    }

    globalThis.betterActionLogger?.add("space.deletionProtection.enable");
    await spacesStore.fetch(undefined, {
      onError: "warning",
    });
    await spacesStore.fetchFull(spaceId, {
      onError: "warning",
    });
  });
  isDeletionProtectionUpdating.value = false;
}

/**
 * Disable deletion protection after verifying the current password.
 *
 * @param password - Current password submitted in the dialog
 */
async function disableDeletionProtection(password: string) {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isDeletionProtectionUpdating.value) {
    return;
  }

  deletionProtectionPasswordError.value = null;
  isDeletionProtectionUpdating.value = true;
  let isUpdated = false;

  await containerLoading.track(async () => {
    const result = await spacesStore.updateDeletionProtection(
      spaceId,
      {
        enabled: false,
        password,
      },
      {
        onError: "silent",
      },
    );
    if (!result.ok) {
      if (result.error.cancelled) {
        return;
      }
      __handlePasswordActionError(
        result.error.code,
        deletionProtectionPasswordError,
      );
      return;
    }

    isUpdated = true;
    globalThis.betterActionLogger?.add("space.deletionProtection.disable");
    await spacesStore.fetch(undefined, {
      onError: "warning",
    });
    await spacesStore.fetchFull(spaceId, {
      onError: "warning",
    });
  });

  isDeletionProtectionUpdating.value = false;
  if (isUpdated) {
    isDisableProtectionDialogOpen.value = false;
  }
}

/**
 * Fullscreen mode of the active space
 *
 * @description
 * Pure UI state of the current session, never persisted anywhere (neither
 * on the server nor in local / session storage). The mode belongs to the
 * active space only and is reset on its change. The watcher below
 * applies it as a class on `document.body` — the hidden elements (the app
 * header and the spaces tab bar) are styled by global CSS rules
 */
const isFullscreenModel = shallowRef(false);

/**
 * Leave fullscreen while preserving the active feature context.
 *
 * @description
 * The exit control disappears on completion, so restore focus to the stable
 * space menu after Vue updates the header. Selection and drag mode keep their
 * own independent state.
 */
function exitFullscreen() {
  if (!isFullscreenModel.value) {
    return;
  }

  isFullscreenModel.value = false;
  nextTick(() => spaceMenuButtonRef.value?.focus());
}

watch(isFullscreenModel, (fullscreen) => {
  document.body.classList.toggle("fullscreen-mode", fullscreen);
});

// The mode must not outlive the component — remove the class on unmount
onBeforeUnmount(() => {
  document.body.classList.remove("fullscreen-mode");
  activeSpaceDeleteActions.clear();
  tutorialEventListeners.clear();
});

/**
 * Route the Delete key to an active selection or the space, toggle the
 * fullscreen mode on the `F` key press, leave fullscreen on unclaimed Escape
 *
 * @description
 * Escape reaches this handler only after overlays and an active context have
 * had priority in the application capture handler.
 *
 * An open feature menu gets the first chance to own Delete independently of
 * browser focus. Otherwise an active `SelectionActions` owns Delete even when
 * its entities do not support deletion; its registered no-op prevents a
 * fallback to deleting the space. Without another owner, Delete opens the
 * space dialog.
 *
 * The `F` key is matched by `event.code` (`KeyF`), so it works in any keyboard
 * layout. Ignored while any dialog is open (the dialog owns keyboard input)
 * or when a modifier key is held. An open feature menu owns Delete even when
 * browser focus stayed in an editable field; without that owner, editable
 * fields keep every shortcut disabled so typing cannot trigger actions.
 *
 * @param event - Keydown event on the document
 */
function onKeydown(event: KeyboardEvent) {
  const isFullscreenKey = event.code === "KeyF";

  if (
    event.defaultPrevented ||
    (event.key !== "Delete" && event.key !== "Escape" && !isFullscreenKey) ||
    isDeleteDialogOpen.value ||
    document.querySelector('[role="dialog"], [role="alertdialog"]') !== null ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.shiftKey ||
    !(event.target instanceof HTMLElement)
  ) {
    return;
  }

  const isEditableTarget =
    event.target.isContentEditable ||
    event.target.closest("input, textarea") !== null;

  if (event.key === "Delete") {
    const isHandledByActiveSpaceFeature = [
      ...activeSpaceDeleteActions,
    ]
      .reverse()
      .some((deleteAction) => deleteAction());
    if (isHandledByActiveSpaceFeature) {
      return;
    }

    if (isEditableTarget) {
      return;
    }

    const selectionDeleteAction = [
      ...selectionDeleteActions,
    ].at(-1);
    if (selectionDeleteAction) {
      selectionDeleteAction();
    } else {
      isDeleteDialogOpen.value = true;
    }
    return;
  }

  if (isEditableTarget) {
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
 * Duplicate the active space, activate the copy and refresh its data
 *
 * @description
 * The copy keeps common fields and the data prepared by its type's adapter,
 * but is never pinned. The created id is activated
 * explicitly because refreshing the list preserves the previous active id
 * while that space still exists. Activation happens after the list
 * refresh; the registered space content reacts to the new active id and
 * loads the copy's full data through its normal lifecycle.
 *
 * The duplicate and list-refresh round trip runs inside
 * `containerLoading.track`, so the space area shows the updating outline
 * while it is in flight (and its content is blocked from interaction)
 */
async function duplicateSpace() {
  const spaceId = activeSpace.value?.id;
  if (
    !(spaceId && isDuplicationSupported.value) ||
    containerLoading.isLoading.value
  ) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await spacesStore.duplicate(spaceId, {
      onError: "silent",
    });
    if (!result.ok) {
      if (result.error.cancelled || result.error.code === 401) {
        return;
      }

      if (result.error.code === 422) {
        toast.show({
          description: t("errors.duplication_unsupported"),
          type: "error",
        });
      } else {
        const toastContent = resolveErrorToast(
          undefined,
          result.error.code,
          result.error.message,
        );
        if (toastContent) {
          toast.show({
            description: tGlobal(toastContent.messageKey),
            type: toastContent.type,
          });
        }
      }
      return;
    }

    toast.show({
      description: t("duplicate_success"),
      type: "success",
    });

    await spacesStore.fetch(undefined, {
      onError: "warning",
    });

    activeSpaceStore.setActive(result.data.id);
  });
}

/**
 * Save the space name or description immediately and refresh authoritative data.
 *
 * @description
 * Empty values clear the field. A failed save restores the entered draft once
 * loading has ended, unless the request was cancelled or the active space
 * changed. The container owns the pending indicator and interaction blocking.
 *
 * @param entity - Field of the space to update.
 * @param value - New, already trimmed field value.
 */
async function onFieldSave(entity: "name" | "description", value: string) {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isFieldSaving.value) {
    return;
  }

  isFieldSaving.value = true;
  const toUpdate: SpaceDataToUpdate =
    entity === "name"
      ? {
          name: value.length > 0 ? value : null,
        }
      : {
          description: value.length > 0 ? value : null,
        };
  let isSaved = false;
  let shouldRestoreDraft = false;

  try {
    await containerLoading.track(async () => {
      const result = await spacesStore.update(spaceId, toUpdate);
      if (!result.ok) {
        shouldRestoreDraft =
          !result.error.cancelled && result.error.code !== 401;
        return;
      }

      isSaved = true;
      await spacesStore.fetch(undefined, {
        onError: "warning",
      });
      await spacesStore.fetchFull(spaceId, {
        onError: "warning",
      });
    });
  } finally {
    isFieldSaving.value = false;
  }

  if (activeSpace.value?.id !== spaceId) {
    return;
  }
  if (shouldRestoreDraft) {
    await nextTick();
    if (activeSpace.value?.id !== spaceId) {
      return;
    }
    const field = entity === "name" ? nameFieldRef : descriptionFieldRef;
    field.value?.startEditing(value);
    return;
  }
  if (isSaved && entity === "description") {
    isDescriptionEditing.value = false;
  }
}

/**
 * Delete the active space and refresh the spaces list
 *
 * @description
 * `fetch` also updates the active space, so no manual focus / activation
 * handling is needed here. The dialog stays open with the loader until the
 * round trip is finished, so a repeated confirmation cannot start a second
 * deletion. On failure it stays open, so the user can retry the deletion
 */
async function onDeleteConfirm(password?: string) {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isDeleting.value) {
    return;
  }

  isDeleting.value = true;
  deletionPasswordError.value = null;

  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await spacesStore.remove(
      spaceId,
      password === undefined
        ? undefined
        : {
            password,
          },
      {
        onError: "silent",
      },
    );
    if (!result.ok) {
      if (result.error.cancelled) {
        return;
      }
      __handlePasswordActionError(result.error.code, deletionPasswordError);

      // The protection state may have changed in another session after this
      // dialog opened. Refresh so a retry uses the correct dialog variant.
      if (result.error.code === 422 && password === undefined) {
        await spacesStore.fetch(undefined, {
          onError: "warning",
        });
        await spacesStore.fetchFull(spaceId, {
          onError: "warning",
        });
      }
      return;
    }

    isDeleted = true;

    toast.show({
      description: t("delete_success"),
      type: "success",
    });

    await spacesStore.fetch(undefined, {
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
  if (activeSpace.value) {
    document.getElementById(spaceTabId(activeSpace.value.id))?.focus();
  }
}
</script>

<style scoped>
.space {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: var(--s-6);

  min-height: 0;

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

      .archive_tag {
        display: inline-flex;
        align-items: center;
        flex-shrink: 0;
        gap: var(--s-2);
        margin-inline-end: var(--s-3);
        padding: var(--s-2) var(--s-6) var(--s-2) var(--s-3);
        border-radius: var(--br-2);
        background-color: var(--plt-neutral-bg-active);
        color: var(--plt-neutral-text-default);
        white-space: nowrap;

        @media (width < 48rem) {
          padding: var(--s-2);
        }
      }
    }
  }

  .name {
    min-height: 1lh;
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

  .space_timestamps {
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
