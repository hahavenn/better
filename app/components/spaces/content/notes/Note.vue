<template>
  <!-- biome-ignore lint/a11y/noNoninteractiveElementInteractions: native HTML5 drag-and-drop requires dragover on the drop target card; the keyboard alternative is the drag handle button (Alt + arrows) -->
  <li
    class="note"
    tabindex="-1"
    ref="noteRootRef"
    :class="[
      {
        dragging: isDragging,
        loading_outline: isNoteHighlighted || isUploading || isUploadWaiting,
        upload_waiting: isUploadWaiting,
        selection_active: isSelectionActive,
        selected,
      },
      (isNoteHighlighted || isUploading) && !isUploadWaiting
        ? `loading_gradient-${selectionGradientType}`
        : undefined,
    ]"
    @dragover="onNoteCardDragover"
  >
    <svg
      aria-hidden="true"
      class="file_drop_outline"
      focusable="false"
      v-if="isFileDragOver"
      :class="`loading_gradient-${selectionGradientType}`"
    >
      <defs>
        <mask
          maskUnits="userSpaceOnUse"
          :id="fileDropMaskId"
        >
          <rect />
        </mask>
      </defs>
      <foreignObject
        height="100%"
        width="100%"
        :mask="`url(#${fileDropMaskId})`"
      >
        <div class="file_drop_gradient" />
      </foreignObject>
    </svg>

    <div
      class="drag_controls"
      v-if="isDesktop && isNoteDragging"
    >
      <span
        class="a11y_visible"
        :id="noteReorderHintId"
      >
        {{ t("reorder_hint") }}
      </span>
      <UiButton
        class="drag_handle"
        data-action-log="note.reorder"
        data-note-drag-handle
        draggable="true"
        ref="dragHandleRef"
        :aria-describedby="noteReorderHintId"
        :aria-label="t('actions.drag_note')"
        :icon="{
          icon: 'drag_indicator',
          rotateTurn: 0.25,
        }"
        :no-background="true"
        @dragend="notesDnd?.onDragend"
        @dragstart="notesDnd?.onDragstart(props.note.id, $event)"
        @keydown="onDragHandleKeydown"
      />
    </div>

    <header>
      <UiCheckbox
        class="note_selection"
        data-action-log="note.selection.toggle"
        v-if="isSelectionActive"
        v-model="selected"
        :aria="{
          label: t('actions.select', {
            name: props.note.name ?? t('untitled'),
          }),
        }"
        :label-visible="false"
      />

      <UiEditableField
        class="note_name"
        data-action-log="note.name.edit"
        ref="nameFieldRef"
        :aria-label="props.note.name ? undefined : t('untitled')"
        :entity-label="t('name_entity')"
        :is-loading="isNameSaving"
        :value="props.note.name"
        @save="onNameSave"
      >
        <h3>{{ props.note.name ?? "" }}</h3>
      </UiEditableField>

      <span
        class="completion_count text_small"
        v-if="completableItemsCount > 0"
        :aria-label="
          t('completion_count', {
            completed: completedItemsCount,
            total: completableItemsCount,
          })
        "
      >
        {{ `(${completedItemsCount}/${completableItemsCount})` }}
      </span>
      <div class="header_controls">
        <UiButton
          class="collapse_control"
          data-action-log="note.expand.toggle"
          square
          ref="noteExpandBtnRef"
          :aria-label="
            isItemsExpanded ? t('actions.collapse') : t('actions.expand')
          "
          :icon="{
            icon: isItemsExpanded ? 'collapse' : 'expand',
            scale: 0.8,
          }"
          :size="'--s-11'"
          @click="expandBtnClickHandler"
        />
        <UiDropdown
          class="note_menu"
          ref="noteDropdownRef"
          v-model:open="isDropdownOpen"
          :align="'right'"
          :fit-content="dropdownView === 'palette'"
          :side="'bottom'"
          @keydown="onDropdownKeydown"
          @open-change="onDropdownOpenChange"
        >
          <template #trigger="{ open, panelId, toggle }">
            <UiButton
              aria-haspopup="true"
              class="menu_trigger"
              data-action-log="note.menu.toggle"
              square
              ref="menuTriggerRef"
              :aria-controls="panelId"
              :aria-expanded="open"
              :aria-label="t('actions.menu')"
              :data-tutorial-target="NOTES_TUTORIAL_TARGETS.NOTE_MENU"
              :icon="{
                icon: 'more',
              }"
              :is-active="open"
              :is-loading="isPaletteSaving"
              :size="'--s-11'"
              @click="toggle"
            />
          </template>

          <template v-if="dropdownView === 'actions'">
            <UiButton
              data-action-log="note.name.edit"
              :content-align="'left'"
              :icon="{
                icon: props.note.name ? 'edit' : 'add',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="
                editName();
                noteDropdownRef?.toggle();
              "
            >
              <span>
                {{
                  props.note.name
                    ? t("actions.edit_name")
                    : t("actions.add_name")
                }}
              </span>
            </UiButton>

            <UiButton
              ref="paletteActionRef"
              :content-align="'left'"
              :disabled="isPaletteSaving"
              :icon="{
                icon: 'palette',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="openPalettePicker"
            >
              {{ t("actions.color") }}
            </UiButton>

            <UiButton
              data-action-log="noteItem.create.open"
              :content-align="'left'"
              :data-tutorial-target="NOTES_TUTORIAL_TARGETS.ADD_ITEM"
              :disabled="props.itemSelectionActive"
              :icon="{
                icon: 'add',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="__openAddItemFromMenu"
            >
              <span>{{ t("actions.add_item_short") }}</span>
            </UiButton>

            <UiButton
              data-action-log="noteItem.selection.start"
              :content-align="'left'"
              :disabled="
                props.note.items.length === 0 || props.itemSelectionActive
              "
              :icon="{
                icon: 'check_circle',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="startItemSelection(false)"
            >
              <span>{{ t("actions.select_items") }}</span>
            </UiButton>

            <UiButton
              :content-align="'left'"
              :data-action-log="
                areAllItemsSelected
                  ? 'noteItem.selection.clearAll'
                  : 'noteItem.selection.selectAll'
              "
              :disabled="props.note.items.length === 0"
              :icon="{
                icon: areAllItemsSelected ? 'close' : 'check_circle',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="toggleAllItems"
            >
              <span>
                {{
                  areAllItemsSelected
                    ? t("actions.clear_item_selection")
                    : t("actions.select_all_items")
                }}
              </span>
            </UiButton>

            <UiButton
              data-action-log="note.duplicate"
              :content-align="'left'"
              :icon="{
                icon: 'copy',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="duplicateNote"
            >
              <span>{{ t("actions.duplicate_note") }}</span>
            </UiButton>

            <UiButton
              data-action-log="note.copy.open"
              :content-align="'left'"
              :icon="{
                icon: 'copy',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="dropdownView = 'copy'"
            >
              <span>{{ t("actions.copy_to") }}</span>
            </UiButton>

            <UiButton
              data-action-log="note.move.open"
              :content-align="'left'"
              :icon="{
                icon: 'move_item',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="dropdownView = 'move'"
            >
              <span>{{ t("actions.move_to") }}</span>
            </UiButton>

            <UiButton
              data-action-log="note.delete.request"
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
              @click="deleteNoteHandler"
            >
              <span>{{ t("actions.delete_note") }}</span>
            </UiButton>

            <UiDivider :thickness="'--s-1'" />

            <UiCheckbox
              data-action-log="note.completable.toggle"
              full-hover
              no-background
              v-model="noteCanBeComplete"
              :label="t('actions.can_be_complete')"
            />
          </template>

          <fieldset
            class="palette_options"
            v-else-if="dropdownView === 'palette'"
          >
            <legend class="a11y_visible">{{ t("actions.color") }}</legend>
            <UiButton
              :content-align="'left'"
              :icon="{
                icon: 'arrow_back',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="closePalettePicker"
            >
              {{ $t("action.back") }}
            </UiButton>
            <UiPaletteGrid
              ref="paletteGridRef"
              :disabled="isPaletteSaving"
              :selected="notePalette"
              @select="savePalette"
            />
            <UiDivider :thickness="'--s-1'" />
            <UiButton
              ref="themeColorRef"
              :aria-pressed="notePalette === null"
              :disabled="isPaletteSaving"
              :icon="{
                icon: notePalette === null ? 'check' : 'palette',
              }"
              :palette="themePalette ?? 'neutral'"
              :use-thematic-palette="false"
              @click="savePalette(null)"
            >
              {{ t("theme_color") }}
            </UiButton>
          </fieldset>

          <template v-else>
            <UiButton
              :content-align="'left'"
              :data-action-log="`note.${dropdownView}.back`"
              :disabled="isTransferPending"
              :icon="{
                icon: 'arrow_back',
              }"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="dropdownView = 'actions'"
            >
              {{ $t("action.back") }}
            </UiButton>

            <strong class="dropdown_heading">
              {{ transferSpaceHeading }}
            </strong>

            <UiDivider :thickness="'--s-1'" />

            <UiButton
              :content-align="'left'"
              :data-action-log="`note.${dropdownView}.createSpace`"
              :disabled="isTransferPending"
              :icon="{
                icon: 'add',
              }"
              :is-loading="isNavigatingToCreate"
              :no-background="true"
              :size="'--s-13'"
              @click="transferToNewSpace"
            >
              {{ t("actions.create_space") }}
            </UiButton>

            <UiButton
              v-for="space in transferTargets"
              :key="space.id"
              :content-align="'left'"
              :data-action-log="`note.${dropdownView}`"
              :disabled="isTransferPending"
              :is-loading="selectedTargetId === space.id"
              :no-background="true"
              :no-border="true"
              :size="'--s-13'"
              @click="transferToSpace(space.id)"
            >
              {{ space.name ?? t("untitled_space") }}
            </UiButton>
          </template>
        </UiDropdown>
      </div>
    </header>

    <UiDivider
      class="header_divider"
      :palette="palette"
      :thickness="'--s-1'"
    />

    <UiCustomScroll :palette>
      <ul ref="accordionElRef">
        <NoteItem
          v-for="noteItem in props.note.items"
          :key="noteItem.id"
          :can-be-complete="props.note.canBeComplete"
          :note-id="props.note.id"
          :note-item="noteItem"
          :palette="controlPalette"
          :selected="props.selectedItemIds.includes(noteItem.id)"
          :selection-active="props.itemSelectionActive"
          @content-resize="recalculateAccordionHeight"
          @edit-start="recalculateAccordionHeight"
          @media-open="openMedia(noteItem.id)"
          @removed="focusAddItemButton"
          @review-replacement="reviewReplacement"
          @selection-toggle="emit('itemSelectionToggle', noteItem.id, $event)"
        />

        <li
          class="pending_upload"
          v-for="upload in noteUploads"
          :key="upload.id"
        >
          <button
            data-action-log="uploads.panel.open"
            type="button"
            @click="uploadsStore.isOpen = true"
          >
            <UiIcon icon="cloud_upload" />
            <span
              >{{ upload.name
              }}<small class="text_small">{{
                $t(`uploads.statuses.${upload.status}`)
              }}</small></span
            >
          </button>
          <ProgressBar
            :animated="
              [
                'uploading',
                'paused',
                'waiting',
                'reselect',
              ].includes(upload.status)
            "
            :aria="{
              label: upload.name,
            }"
            :completed="upload.bytes"
            :gradient="
              [
                'paused',
                'waiting',
                'reselect',
              ].includes(upload.status)
                ? 'neutral'
                : upload.gradientType
            "
            :segmented="false"
            :total="Math.max(1, upload.size)"
          />
        </li>

        <RecordingDrafts
          :disabled="props.itemSelectionActive"
          :note-id="props.note.id"
          @resize="onRecordingsResize"
        />

        <form
          v-show="isEnterNewItemVisible && !props.itemSelectionActive"
          ref="addItemFormRef"
          :data-tutorial-target="NOTES_TUTORIAL_TARGETS.CREATE_ITEM_FORM"
          @focusout="addItemFormFocusoutHandler"
          @submit.prevent="addItemSubmitHandler"
        >
          <UiInput
            ref="enterNewItemRef"
            v-model="newItemValue"
            :button="{
              actionLog: 'noteItem.create',
              type: 'submit',
              ariaLabel: t('actions.add_item'),
            }"
            :icon="{
              icon: 'check',
            }"
            :is-loading="isAddingItem"
            :label="t('new_item_label')"
            @btnClick="addItemSubmitHandler"
            @cancel="cancelAddInputHandler"
            @emptyBackspace="cancelAddInputHandler"
            @enter="addItemSubmitHandler"
          />
          <AttachmentMenu
            class="attach_files"
            :disabled="props.itemSelectionActive"
            :note-id="props.note.id"
            :space-id="props.note.spaceId"
            @busy="isChoosingFiles = $event"
            @files="enqueueFiles"
            @picker-closed="enterNewItemRef?.focus()"
            @selected="isItemsExpanded = true"
          />
        </form>
      </ul>
    </UiCustomScroll>

    <div class="controls">
      <UiButton
        class="add_item_control"
        data-action-log="noteItem.create.open"
        ref="addItemBtnRef"
        :aria-label="t('actions.add_item')"
        :aria-pressed="isEnterNewItemVisible"
        :data-tutorial-target="NOTES_TUTORIAL_TARGETS.ADD_ITEM"
        :disabled="props.itemSelectionActive"
        :icon="{
          icon: 'add',
          rotateTurn: isEnterNewItemVisible ? -0.125 : 0,
        }"
        @click="addBtnClickHandler"
      />
    </div>

    <SelectionActions
      delete-action-log="noteItem.selection.delete.request"
      reset-action-log="noteItem.selection.reset"
      v-if="props.itemSelectionActive"
      v-model:open="isItemSelectionActionsOpen"
      :delete-action="requestSelectedItemsDeletion"
      :is-loading="isItemSelectionPending"
      :selected-count="props.selectedItemIds.length"
      @reset="resetItemSelection"
    >
      <template v-if="itemSelectionView === 'actions'">
        <UiButton
          data-action-log="noteItem.selection.copy.open"
          :content-align="'left'"
          :disabled="props.selectedItemIds.length === 0"
          :icon="{
            icon: 'copy',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openItemTransfer('copy')"
        >
          {{ t("selection.copy_to") }}
        </UiButton>
        <UiButton
          data-action-log="noteItem.selection.move.open"
          :content-align="'left'"
          :disabled="props.selectedItemIds.length === 0"
          :icon="{
            icon: 'move_item',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openItemTransfer('move')"
        >
          {{ t("selection.move_to") }}
        </UiButton>
        <UiButton
          data-action-log="noteItem.selection.duplicate"
          :content-align="'left'"
          :disabled="props.selectedItemIds.length === 0"
          :icon="{
            icon: 'copy',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="duplicateSelectedItems"
        >
          {{ t("selection.duplicate") }}
        </UiButton>
        <UiButton
          data-action-log="noteItem.selection.delete.request"
          palette="red"
          :content-align="'left'"
          :disabled="props.selectedItemIds.length === 0"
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
          @click="requestSelectedItemsDeletion"
        >
          {{ t("selection.delete") }}
        </UiButton>
      </template>

      <template v-else-if="itemSelectionView === 'spaces'">
        <UiButton
          :content-align="'left'"
          :data-action-log="`noteItem.selection.${itemTransferOperation}.space.back`"
          :disabled="isItemSelectionPending"
          :icon="{
            icon: 'arrow_back',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="backToItemSelectionActions"
        >
          {{ $t("action.back") }}
        </UiButton>
        <strong class="dropdown_heading">{{ itemTransferSpaceHeading }}</strong>
        <UiDivider :thickness="'--s-1'" />
        <UiButton
          :content-align="'left'"
          :data-action-log="`noteItem.selection.${itemTransferOperation}.createSpace`"
          :disabled="isItemSelectionPending"
          :icon="{
            icon: 'add',
          }"
          :is-loading="isNavigatingWithSelectedItems"
          :no-background="true"
          :size="'--s-13'"
          @click="transferSelectedItemsToNewSpace"
        >
          {{ t("actions.create_space") }}
        </UiButton>
        <UiButton
          v-for="space in itemTransferSpaces"
          :key="space.id"
          :content-align="'left'"
          :data-action-log="`noteItem.selection.${itemTransferOperation}.space.select`"
          :disabled="isItemSelectionPending"
          :is-loading="selectedItemTransferSpaceId === space.id"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="selectItemTransferSpace(space.id)"
        >
          {{ space.name ?? t("untitled_space") }}
        </UiButton>
      </template>

      <template v-else>
        <UiButton
          :content-align="'left'"
          :data-action-log="`noteItem.selection.${itemTransferOperation}.note.back`"
          :disabled="isItemSelectionPending"
          :icon="{
            icon: 'arrow_back',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="backToItemTransferSpaces"
        >
          {{ $t("action.back") }}
        </UiButton>
        <strong class="dropdown_heading">{{
          selectedItemTransferSpaceName
        }}</strong>
        <UiDivider :thickness="'--s-1'" />
        <p
          class="empty_targets"
          v-if="itemTransferTargetNotes.length === 0"
        >
          {{ t("selection.no_target_notes") }}
        </p>
        <template v-else>
          <UiButton
            v-for="targetNote in itemTransferTargetNotes"
            :key="targetNote.id"
            :content-align="'left'"
            :data-action-log="`noteItem.selection.${itemTransferOperation}`"
            :disabled="isItemSelectionPending"
            :is-loading="selectedItemTransferNoteId === targetNote.id"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="transferSelectedItems(targetNote.id)"
          >
            {{ targetNote.name ?? t("selection.untitled_note") }}
          </UiButton>
        </template>
      </template>
    </SelectionActions>

    <UiConfirmDialog
      confirm-action-log="note.delete.confirm"
      type="danger"
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('delete_confirm_description', {
          name: props.note.name ?? t('untitled'),
        })
      "
      :is-loading="isDeleting"
      :title="t('delete_confirm_title')"
      @confirm="deleteNote"
    />

    <UiConfirmDialog
      confirm-action-log="noteItem.selection.delete.confirm"
      type="danger"
      v-model="isDeleteSelectedItemsDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('selection.delete_confirm_description', {
          count: props.selectedItemIds.length,
        })
      "
      :is-loading="isItemSelectionPending"
      :title="t('selection.delete_confirm_title')"
      @confirm="deleteSelectedItems"
    />
    <MediaReview
      v-if="reviewFiles.length || reviewItemId"
      :files="reviewFiles"
      :initial-item-id="reviewItemId ?? undefined"
      :note-id="props.note.id"
      :note-items="props.note.items"
      :replacement="reviewReplacementTarget ?? undefined"
      :space-id="props.note.spaceId"
      @close="closeMediaReview"
    />
  </li>
</template>

<i18n
  lang="json"
  src="./Note.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useId,
  useTemplateRef,
  watch,
} from "vue";
import { navigateTo, useEventListener, useI18n, useLocalePath } from "#imports";

import type { NotesCreationPostAction } from "~/components/spaces/creation/notes/types.js";
import type { AutoGeneratedPalettes } from "~/types/color/autoGeneratedPalettes.js";
import type { UploadTarget } from "~/types/uploads.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";
import type { NoteFileReplacement } from "~~/shared/types/spaces/values/notes/items/files.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import PATHS from "~/constants/app/paths.js";
import THEME_PALETTE_KEY from "~/constants/color/themePaletteKey.js";
import { NOTES_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/notes.js";
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";
import { NOTE_ITEMS_TYPES } from "~~/shared/constants/spaces/values/notes/items/noteItems.js";

import noteItemsToCreationPreset from "~/utils/spaces/values/notes/items/toCreationPreset.js";
import toCreationPreset from "~/utils/spaces/values/notes/toCreationPreset.js";
import createUploadTarget from "~/utils/spaces/values/notes/uploads/createTarget.js";
import readUploadTarget from "~/utils/spaces/values/notes/uploads/readTarget.js";
import getItemType from "~~/shared/helpers/files/getItemType.js";

import useSelectionStore from "~/stores/selection/index.js";
import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useSpacesStore from "~/stores/spaces/index.js";
import useNotesStore from "~/stores/spaces/values/notes/index.ts";
import useNoteItemsStore from "~/stores/spaces/values/notes/items/noteItems.js";
import useRecordingsStore from "~/stores/spaces/values/notes/recordings/index.js";
import useNotesUiStore from "~/stores/spaces/values/notes/ui.ts";
import useNoteUploadsStore from "~/stores/spaces/values/notes/uploads.js";
import useUploadsStore from "~/stores/uploads/index.js";

import useAccordionElement from "~/composables/useAccordionElement.js";
import useActiveSpace from "~/composables/useActiveSpace.js";
import useBreakpoints from "~/composables/useBreakpoints.ts";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useLoadingGradient from "~/composables/useLoadingGradient.ts";
import useNotesFullSpace from "~/composables/useNotesFullSpace.js";
import useReducedMotion from "~/composables/useReducedMotion.ts";
import useToast from "~/composables/useToast.js";

import { ActiveSpaceDeleteActionRegistrationKey } from "~/components/spaces/provideInject.js";
import { notesDragAndDropKey, notesRefreshKey } from "./provideInject.js";

import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";
import SelectionActions from "~/components/shared/SelectionActions/SelectionActions.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiCustomScroll from "~/components/ui/CustomScroll/UiCustomScroll.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";
import UiPaletteGrid from "~/components/ui/PaletteGrid/UiPaletteGrid.vue";
import AttachmentMenu from "./attachments/AttachmentMenu.vue";
import MediaReview from "./attachments/MediaReview.vue";
import NoteItem from "./NoteItem.vue";
import RecordingDrafts from "./recordings/RecordingDrafts.vue";

const { t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();
const { isDesktop } = useBreakpoints();
const activeSpace = useActiveSpace();
const containerLoading = useContainerLoading();
const uploadsStore = useUploadsStore();
const noteUploadsStore = useNoteUploadsStore();
const recordingsStore = useRecordingsStore();
const noteRootRef = useTemplateRef<HTMLElement>("noteRootRef");
const isChoosingFiles = shallowRef(false);
const reviewFiles = shallowRef<File[]>([]);
const reviewItemId = shallowRef<string | null>(null);
const reviewReplacementTarget = shallowRef<NoteFileReplacement | null>(null);
function closeMediaReview() {
  reviewFiles.value = [];
  reviewItemId.value = null;
  reviewReplacementTarget.value = null;
}
function openMedia(itemId: string) {
  if (!props.itemSelectionActive) {
    closeMediaReview();
    reviewItemId.value = itemId;
  }
}
function reviewReplacement(file: File, target: UploadTarget) {
  const replacement = readUploadTarget(target)?.replacement;
  if (!replacement || props.itemSelectionActive) {
    return;
  }
  closeMediaReview();
  reviewFiles.value = [
    file,
  ];
  reviewReplacementTarget.value = replacement;
}
const isFileDragOver = shallowRef(false);
const fileDropMaskId = `note-file-drop-${useId()}`;
const noteUploads = computed(() =>
  uploadsStore.tasks.filter(
    (task) =>
      readUploadTarget(task.target)?.noteId === props.note.id &&
      task.status !== "complete",
  ),
);
const isUploading = computed(() =>
  noteUploads.value.some((task) =>
    [
      "reserving",
      "preparing",
      "uploading",
      "finalizing",
    ].includes(task.status),
  ),
);
/**
 * Show the neutral outline while uploads await a user or connection.
 *
 * @description
 * Active work takes priority when the note also contains suspended uploads.
 */
const isUploadWaiting = computed(
  () =>
    !isUploading.value &&
    noteUploads.value.some((task) =>
      [
        "paused",
        "reselect",
        "waiting",
      ].includes(task.status),
    ),
);
const creationStore = useSpaceCreationStore();
const notesStore = useNotesStore();
const noteItemsStore = useNoteItemsStore();
const reducedMotion = useReducedMotion();
const toast = useToast();
const spacesStore = useSpacesStore();
const { spaces } = storeToRefs(spacesStore);
const selectionStore = useSelectionStore();
const { isActive: isSelectionActive, selectedIds } =
  storeToRefs(selectionStore);

const props = defineProps<{
  itemSelectionActive: boolean;
  note: NoteBaseWithItems;
  selectedItemIds: readonly NoteItemBase["id"][];
}>();

// A moved note keeps its drafts, but their eventual upload destination changes.
watch(
  () => props.note.spaceId,
  (spaceId) => {
    recordingsStore.updateDestination(props.note.id, spaceId);
  },
  {
    immediate: true,
  },
);

useEventListener(noteRootRef, "focusin", () => {
  recordingsStore.focusNote(props.note.id);
});

const selected = computed({
  get: () => selectedIds.value.includes(props.note.id),
  set: (value: boolean) => selectionStore.toggle(props.note.id, value),
});
const isNoteHighlighted = computed(
  () => selected.value || props.itemSelectionActive,
);
const selectionGradientType = useLoadingGradient(
  () =>
    isFileDragOver.value ||
    ((isNoteHighlighted.value || isUploading.value) && !isUploadWaiting.value),
);

const emit = defineEmits<{
  itemSelectionReset: [];
  itemSelectionStart: [
    noteId: NoteBaseWithItems["id"],
    selectAll: boolean,
  ];
  itemSelectionToggle: [
    noteItemId: NoteItemBase["id"],
    selected: boolean,
  ];
  removed: [];
}>();

const palette: AutoGeneratedPalettes = "neutral";
const notePalette = shallowRef(props.note.palette);
const isPaletteSaving = shallowRef(false);
const themePalette = inject(THEME_PALETTE_KEY, undefined);
const controlPalette = computed(
  () => notePalette.value ?? themePalette?.value ?? "neutral",
);
provide(THEME_PALETTE_KEY, controlPalette);

const paletteGridRef =
  useTemplateRef<InstanceType<typeof UiPaletteGrid>>("paletteGridRef");
const themeColorRef =
  useTemplateRef<InstanceType<typeof UiButton>>("themeColorRef");
const paletteActionRef =
  useTemplateRef<InstanceType<typeof UiButton>>("paletteActionRef");
const menuTriggerRef =
  useTemplateRef<InstanceType<typeof UiButton>>("menuTriggerRef");
let paletteGeneration = 0;

watch(
  [
    () => props.note.id,
    () => props.note.spaceId,
    () => activeSpace.value?.id,
  ],
  () => {
    paletteGeneration += 1;
    isPaletteSaving.value = false;
    notePalette.value = props.note.palette;
  },
  {
    flush: "sync",
  },
);
watch(
  () => props.note.palette,
  (value) => {
    if (!isPaletteSaving.value) {
      notePalette.value = value;
    }
  },
);
onBeforeUnmount(() => {
  paletteGeneration += 1;
});

/**
 * Replace note actions with the picker and focus its current choice.
 */
async function openPalettePicker() {
  if (isPaletteSaving.value) {
    return;
  }
  dropdownView.value = "palette";
  await nextTick();
  if (!isDropdownOpen.value || dropdownView.value !== "palette") {
    return;
  }
  if (notePalette.value === null) {
    themeColorRef.value?.$el.focus({
      preventScroll: true,
    });
  } else {
    paletteGridRef.value?.focusSelection();
  }
}

/**
 * Return to the note actions and restore focus to the color entry.
 */
async function closePalettePicker() {
  dropdownView.value = "actions";
  await nextTick();
  if (isDropdownOpen.value && dropdownView.value === "actions") {
    paletteActionRef.value?.$el.focus({
      preventScroll: true,
    });
  }
}

/**
 * Save a palette immediately and restore the previous choice on failure.
 *
 * @description
 * The optimistic color belongs to this card. A changed
 * note, active space or unmounted owner invalidates late completions. Session
 * cancellation and error feedback are handled by the existing request owner.
 *
 * @param value - Fixed palette or null to follow the application theme.
 */
async function savePalette(value: NoteBaseWithItems["palette"]) {
  const spaceId = props.note.spaceId;
  const noteId = props.note.id;
  if (isPaletteSaving.value || activeSpace.value?.id !== spaceId) {
    return;
  }

  const generation = paletteGeneration;
  const isCurrent = () => generation === paletteGeneration;
  const previous = notePalette.value;
  isDropdownOpen.value = false;
  if (value === previous) {
    await nextTick();
    if (isCurrent()) {
      menuTriggerRef.value?.$el.focus({
        preventScroll: true,
      });
    }
    return;
  }

  globalThis.betterActionLogger?.add("note.palette.change");
  isPaletteSaving.value = true;
  notePalette.value = value;

  try {
    await containerLoading.track(
      async () => {
        const result = await notesStore.update(spaceId, noteId, {
          palette: value,
        });
        if (!isCurrent()) {
          return;
        }
        if (!result.ok) {
          notePalette.value = previous;
          return;
        }
        await refreshInject?.();
      },
      {
        blocking: false,
      },
    );
  } finally {
    if (isCurrent()) {
      isPaletteSaving.value = false;
      await nextTick();
      if (isCurrent() && document.activeElement === document.body) {
        menuTriggerRef.value?.$el.focus({
          preventScroll: true,
        });
      }
    }
  }
}

type TransferOperation = "copy" | "move";

const dropdownView = shallowRef<"actions" | "palette" | TransferOperation>(
  "actions",
);
const transferSpaceHeading = computed(() =>
  dropdownView.value === "move"
    ? t("move_to_space_heading")
    : t("copy_to_space_heading"),
);
const isDropdownOpen = shallowRef(false);
const selectedTargetId = shallowRef<SpaceBase["id"] | null>(null);
const isNavigatingToCreate = shallowRef(false);
const isTransferPending = computed(
  () => selectedTargetId.value !== null || isNavigatingToCreate.value,
);
const transferTargets = computed(() =>
  spaces.value.filter(
    (space) =>
      space.type === SPACE_TYPES.NOTES && space.id !== activeSpace.value?.id,
  ),
);

const refreshInject = inject(notesRefreshKey);
const notesDnd = inject(notesDragAndDropKey);
const registerActiveSpaceDeleteAction = inject(
  ActiveSpaceDeleteActionRegistrationKey,
  undefined,
);
let unregisterActiveSpaceDeleteAction: (() => void) | undefined;

onMounted(() => {
  unregisterActiveSpaceDeleteAction = registerActiveSpaceDeleteAction?.(
    requestDeleteFromMenu,
  );
});
onBeforeUnmount(() => {
  unregisterActiveSpaceDeleteAction?.();
  recordingsStore.leaveNote(props.note.id);
});
const { expansionRequest, isNoteDragging } = storeToRefs(useNotesUiStore());

/**
 * Is this note card currently being dragged (collapsed into a placeholder)
 */
const isDragging = computed(
  () => notesDnd?.draggedNoteId.value === props.note.id,
);

/**
 * DOM id of the drag handle reorder hint, referenced by `aria-describedby`
 */
const noteReorderHintId = computed(() => `note_${props.note.id}_reorder_hint`);

const completableItemsCount = computed(() =>
  props.note.canBeComplete ? props.note.items.length : 0,
);
const completedItemsCount = computed(() =>
  props.note.canBeComplete
    ? props.note.items.filter((item) => item.complete).length
    : 0,
);

const noteExpandBtnRef = useTemplateRef<HTMLButtonElement>("noteExpandBtnRef");
const addItemBtnRef =
  useTemplateRef<InstanceType<typeof UiButton>>("addItemBtnRef");

/**
 * Full active space (notes with their items and settings), `null`
 * while it is not loaded yet
 */
const notesFullSpace = useNotesFullSpace();

const isItemSelectionActionsOpen = shallowRef(false);
const isItemSelectionPending = defineModel<boolean>("itemSelectionPending", {
  default: false,
});
let itemSelectionGeneration = 0;

/**
 * Capture this card's selection lifetime before awaiting feature work.
 *
 * @return Check that rejects completion from a previous selection or card
 */
function captureItemSelection(): () => boolean {
  const generation = itemSelectionGeneration;
  return () =>
    props.itemSelectionActive && itemSelectionGeneration === generation;
}

onBeforeUnmount(() => {
  itemSelectionGeneration += 1;
});
const isDeleteSelectedItemsDialogOpen = shallowRef(false);
const isNavigatingWithSelectedItems = shallowRef(false);
const itemSelectionView = shallowRef<"actions" | "notes" | "spaces">("actions");
const itemTransferOperation = shallowRef<TransferOperation | null>(null);
const itemTransferTargetNotes = shallowRef<NoteBaseWithItems[]>([]);
const selectedItemTransferSpaceId = shallowRef<SpaceBase["id"] | null>(null);
const selectedItemTransferNoteId = shallowRef<NoteBaseWithItems["id"] | null>(
  null,
);
const selectedItems = computed(() => {
  const selectedIdsSet = new Set(props.selectedItemIds);
  return props.note.items.filter(({ id }) => selectedIdsSet.has(id));
});
const areAllItemsSelected = computed(
  () =>
    props.itemSelectionActive &&
    props.note.items.length > 0 &&
    props.note.items.every(({ id }) => props.selectedItemIds.includes(id)),
);
const itemTransferSpaces = computed(() =>
  spaces.value.filter(({ type }) => type === SPACE_TYPES.NOTES),
);
const itemTransferSpaceHeading = computed(() =>
  itemTransferOperation.value === "move"
    ? t("move_to_space_heading")
    : t("copy_to_space_heading"),
);
const selectedItemTransferSpaceName = computed(() => {
  const space = spaces.value.find(
    ({ id }) => id === selectedItemTransferSpaceId.value,
  );
  return space?.name ?? t("untitled_space");
});
const isDeleteNoteItemsWithoutConfirm = computed(
  () => notesFullSpace.value?.settings.deleteNoteItemsWithoutConfirm === true,
);

function startItemSelection(selectAll: boolean) {
  noteDropdownRef.value?.toggle();
  isItemsExpanded.value = true;
  isEnterNewItemVisible.value = false;
  emit("itemSelectionStart", props.note.id, selectAll);
}

function toggleAllItems() {
  if (props.note.items.length === 0) {
    return;
  }

  if (areAllItemsSelected.value) {
    noteDropdownRef.value?.toggle();
    resetItemSelection();
    return;
  }

  startItemSelection(true);
}

function resetItemSelectionState() {
  isItemSelectionActionsOpen.value = false;
  isDeleteSelectedItemsDialogOpen.value = false;
  isNavigatingWithSelectedItems.value = false;
  itemSelectionView.value = "actions";
  itemTransferOperation.value = null;
  itemTransferTargetNotes.value = [];
  selectedItemTransferSpaceId.value = null;
  selectedItemTransferNoteId.value = null;
}

function resetItemSelection() {
  resetItemSelectionState();
  emit("itemSelectionReset");
}

function openItemTransfer(operation: TransferOperation) {
  if (props.selectedItemIds.length === 0 || isItemSelectionPending.value) {
    return;
  }

  itemTransferOperation.value = operation;
  itemSelectionView.value = "spaces";
}

function backToItemSelectionActions() {
  itemTransferOperation.value = null;
  itemSelectionView.value = "actions";
}

function backToItemTransferSpaces() {
  itemTransferTargetNotes.value = [];
  selectedItemTransferSpaceId.value = null;
  itemSelectionView.value = "spaces";
}

async function selectItemTransferSpace(spaceId: SpaceBase["id"]) {
  if (isItemSelectionPending.value) {
    return;
  }

  selectedItemTransferSpaceId.value = spaceId;
  let targetNotes: NoteBaseWithItems[];
  if (spaceId === activeSpace.value?.id) {
    targetNotes = notesFullSpace.value?.values ?? [];
  } else {
    isItemSelectionPending.value = true;
    const isCurrent = captureItemSelection();
    const result = await spacesStore.getFull(spaceId);
    if (!isCurrent()) {
      return;
    }
    isItemSelectionPending.value = false;
    if (!(result.ok && result.data.type === SPACE_TYPES.NOTES)) {
      selectedItemTransferSpaceId.value = null;
      return;
    }
    targetNotes = result.data.values;
  }

  itemTransferTargetNotes.value = targetNotes.filter(
    ({ id }) => !(spaceId === activeSpace.value?.id && id === props.note.id),
  );
  itemSelectionView.value = "notes";
}

async function duplicateSelectedItems() {
  const spaceId = activeSpace.value?.id;
  if (
    !spaceId ||
    props.selectedItemIds.length === 0 ||
    isItemSelectionPending.value
  ) {
    return;
  }

  const isCurrent = captureItemSelection();
  isItemSelectionPending.value = true;
  let succeeded = false;
  await containerLoading.track(async () => {
    const result = await noteItemsStore.duplicateMany(spaceId, props.note.id, [
      ...props.selectedItemIds,
    ]);
    if (!(result.ok && isCurrent())) {
      return;
    }
    succeeded = true;
    await refreshInject?.();
  });
  if (!isCurrent()) {
    return;
  }
  isItemSelectionPending.value = false;

  if (!succeeded) {
    return;
  }
  toast.show({
    description: t("selection.duplicate_success"),
    type: "success",
  });
  resetItemSelection();
}

async function transferSelectedItems(targetNoteId: NoteBaseWithItems["id"]) {
  const sourceSpaceId = activeSpace.value?.id;
  const targetSpaceId = selectedItemTransferSpaceId.value;
  const operation = itemTransferOperation.value;
  if (
    !(sourceSpaceId && targetSpaceId && operation) ||
    props.selectedItemIds.length === 0 ||
    isItemSelectionPending.value
  ) {
    return;
  }

  selectedItemTransferNoteId.value = targetNoteId;
  const isCurrent = captureItemSelection();
  isItemSelectionPending.value = true;
  const result = await noteItemsStore[
    operation === "copy" ? "copyMany" : "moveMany"
  ](sourceSpaceId, props.note.id, {
    noteItemIds: [
      ...props.selectedItemIds,
    ],
    targetNoteId,
    targetSpaceId,
  });
  if (!isCurrent()) {
    return;
  }
  selectedItemTransferNoteId.value = null;

  if (!result.ok) {
    isItemSelectionPending.value = false;
    return;
  }

  if (operation === "move" || targetSpaceId === sourceSpaceId) {
    await refreshInject?.();
  }
  if (!isCurrent()) {
    return;
  }
  isItemSelectionPending.value = false;
  toast.show({
    description: t(`selection.${operation}_success`),
    type: "success",
  });
  resetItemSelection();
}

async function transferSelectedItemsToNewSpace() {
  const operation = itemTransferOperation.value;
  const sourceSpaceId = activeSpace.value?.id;
  if (
    !(operation && sourceSpaceId) ||
    selectedItems.value.length === 0 ||
    isItemSelectionPending.value
  ) {
    return;
  }

  isNavigatingWithSelectedItems.value = true;
  const isCurrent = captureItemSelection();
  isItemSelectionPending.value = true;
  if (operation === "copy") {
    creationStore.setPreset(noteItemsToCreationPreset(selectedItems.value));
  } else {
    creationStore.setPostAction({
      data: {
        action: "moveNoteItems",
        noteId: props.note.id,
        noteItemIds: [
          ...props.selectedItemIds,
        ],
        sourceSpaceId,
      } satisfies NotesCreationPostAction,
      type: SPACE_TYPES.NOTES,
    });
  }

  const navigationResult = await navigateTo({
    path: localePath(PATHS.CREATE),
    query: {
      type: SPACE_TYPES.NOTES,
    },
  });
  if (!isCurrent()) {
    return;
  }
  if (navigationResult === false) {
    creationStore.reset();
    isNavigatingWithSelectedItems.value = false;
    isItemSelectionPending.value = false;
  }
}

function requestSelectedItemsDeletion() {
  if (props.selectedItemIds.length === 0 || isItemSelectionPending.value) {
    return;
  }

  isItemSelectionActionsOpen.value = false;
  if (isDeleteNoteItemsWithoutConfirm.value) {
    deleteSelectedItems();
    return;
  }
  isDeleteSelectedItemsDialogOpen.value = true;
}

async function deleteSelectedItems() {
  const spaceId = activeSpace.value?.id;
  if (
    !spaceId ||
    props.selectedItemIds.length === 0 ||
    isItemSelectionPending.value
  ) {
    return;
  }

  const isCurrent = captureItemSelection();
  isItemSelectionPending.value = true;
  let succeeded = false;
  await containerLoading.track(async () => {
    const result = await noteItemsStore.removeMany(spaceId, props.note.id, [
      ...props.selectedItemIds,
    ]);
    if (!(result.ok && isCurrent())) {
      return;
    }
    succeeded = true;
    await refreshInject?.();
  });
  if (!isCurrent()) {
    return;
  }
  isItemSelectionPending.value = false;

  if (!succeeded) {
    return;
  }
  isDeleteSelectedItemsDialogOpen.value = false;
  toast.show({
    description: t("selection.delete_success"),
    type: "success",
  });
  resetItemSelection();
}

watch(
  () => props.itemSelectionActive,
  (isActive) => {
    itemSelectionGeneration += 1;
    if (!isActive) {
      resetItemSelectionState();
    }
  },
  {
    flush: "sync",
  },
);

const accordionElRef = useTemplateRef("accordionElRef");
const {
  expanded: isItemsExpanded,
  recalculateHeight: recalculateAccordionHeight,
  scrollToBottom: scrollAccordionToBottom,
} = useAccordionElement({
  accordionEl: accordionElRef,
  accordionId: `noteItems_${props.note.id}`,
  ariaLabel: t("items_list_label"),
  // All breakpoints follow the space's `defaultExpanded` setting (`true`
  // while the full space is not loaded yet — matches the default value)
  expanded: notesFullSpace.value?.settings.defaultExpanded ?? true,
  expandToggleEl: noteExpandBtnRef,
});

watch(
  () => props.note.items.length,
  () => recalculateAccordionHeight(),
  {
    flush: "post",
  },
);

const addItemFormRef = useTemplateRef("addItemFormRef");
const enterNewItemRef = useTemplateRef("enterNewItemRef");
const nameFieldRef =
  useTemplateRef<InstanceType<typeof UiEditableField>>("nameFieldRef");
const noteDropdownRef =
  useTemplateRef<InstanceType<typeof UiDropdown>>("noteDropdownRef");
const dragHandleRef =
  useTemplateRef<InstanceType<typeof UiButton>>("dragHandleRef");
const newItemValue = shallowRef("");
const isEnterNewItemVisible = shallowRef(false);

watch(expansionRequest, (request) => {
  if (request === null) {
    return;
  }

  isItemsExpanded.value = request.expanded;
  if (!request.expanded) {
    isEnterNewItemVisible.value = false;
  }
});

/**
 * Whether the note item creation request is in flight
 *
 * @description
 * Puts the add-item input into the loading state (spinner on its button,
 * blocked input) and blocks repeated submits until the creation is finished
 */
const isAddingItem = shallowRef(false);
watch(isEnterNewItemVisible, async (isVisible) => {
  if (!isVisible) {
    newItemValue.value = "";
    return;
  }

  await focusAndRevealAddItemInput();
});

/**
 * Wait until the browser can apply layout changes after focus
 *
 * @description
 * Vue's `nextTick` covers the DOM update, while the following
 * animation frame lets the browser account for focus-driven viewport changes,
 * including the mobile on-screen keyboard, before the final scroll.
 */
function __waitForBrowserLayout() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

/**
 * Focus the add-item input and keep its form in the visible viewport
 *
 * @description
 * Focus comes before the final scroll because mobile browsers
 * may shrink the visual viewport when the on-screen keyboard opens. The form
 * is checked after every asynchronous boundary so closing it cannot restore
 * stale focus or trigger a late scroll.
 */
async function focusAndRevealAddItemInput() {
  await nextTick();
  if (!isEnterNewItemVisible.value) {
    return;
  }

  recalculateAccordionHeight();
  enterNewItemRef.value?.focus();

  await __waitForBrowserLayout();
  if (!isEnterNewItemVisible.value) {
    return;
  }

  addItemFormRef.value?.scrollIntoView({
    behavior: reducedMotion.value ? "auto" : "smooth",
    block: "nearest",
  });
}

/**
 * Hide the add-item form when focus leaves it
 *
 * @description
 * `focusout` bubbles (unlike `blur`), so the whole form is covered. Focus
 * moves between the form's own elements (input, submit button) without
 * hiding it — checked via `relatedTarget`
 */
async function addItemFormFocusoutHandler(event: FocusEvent) {
  // A button can blur before its click opens a picker or attachment menu.
  await nextTick();
  // While the item is being added the input is `inert`, which blurs it
  // programmatically — the user has not left the form, so it must stay open
  if (
    isAddingItem.value ||
    isChoosingFiles.value ||
    recordingsStore.records.some((record) => record.noteId === props.note.id) ||
    newItemValue.value.length > 0
  ) {
    return;
  }

  const formEl = addItemFormRef.value;

  if (
    formEl === null ||
    (event.relatedTarget instanceof Node &&
      formEl.contains(event.relatedTarget))
  ) {
    return;
  }

  isEnterNewItemVisible.value = false;
}

function expandBtnClickHandler() {
  isItemsExpanded.value = !isItemsExpanded.value;

  if (!isItemsExpanded.value) {
    isEnterNewItemVisible.value = false;
  } else if (isEnterNewItemVisible.value) {
    scrollAccordionToBottom();
  }
}
function addBtnClickHandler() {
  if (props.itemSelectionActive) {
    return;
  }

  isEnterNewItemVisible.value = !isEnterNewItemVisible.value;

  if (!isItemsExpanded.value) {
    isItemsExpanded.value = true;
  }
}

function __openAddItemFromMenu() {
  addBtnClickHandler();
  isDropdownOpen.value = false;
}

function cancelAddInputHandler() {
  isEnterNewItemVisible.value = false;
  nextTick(() => addItemBtnRef.value?.focus());
}

/**
 * Move focus to the add-item button after an item is removed
 */
function focusAddItemButton() {
  nextTick(() => addItemBtnRef.value?.focus());
}

/**
 * Create a new text note item and re-fetch the full space
 *
 * @description
 * The form stays open after a successful creation, so the user can add
 * several items in a row; the input is cleared instead. The whole round trip
 * runs inside `containerLoading.track` with `blocking: false` — the space
 * area shows the updating outline, but its content stays interactive: the
 * form must keep the focus and allow typing the next item
 */
async function addItemSubmitHandler() {
  if (isAddingItem.value) {
    return;
  }

  const value = newItemValue.value.trim();
  if (value.length === 0) {
    return;
  }

  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  isAddingItem.value = true;

  const result = await containerLoading.track(
    () =>
      noteItemsStore.create(spaceId, props.note.id, [
        {
          id: null,
          noteId: props.note.id,
          type: NOTE_ITEMS_TYPES.TEXT,
          value,
          complete: false,
          // Timestamps are generated by the server (null = nothing to put in
          // them) — this is the online path; @todo: once offline creation is
          // implemented, provide client-side timestamps here for offline sync
          createdAt: null,
          updatedAt: null,
        },
      ]),
    {
      blocking: false,
    },
  );

  // Released before the refresh and the focus restore: the input must not
  // stay blocked (`inert`) while the code returns the focus to it
  isAddingItem.value = false;

  if (!result.ok) {
    // The error toast is shown by the store request; the entered item is
    // kept, so the user can retry by submitting again
    return;
  }

  newItemValue.value = "";
  await refreshInject?.();

  // The items list grew after the refresh. Return focus first, so a mobile
  // keyboard can update the visual viewport, then reveal the form in its
  // final position for the next item.
  await focusAndRevealAddItemInput();
}

/**
 * Note 'canBeComplete' toggle
 *
 * @description
 * The setter is invoked by the dropdown checkbox; every toggle is saved
 * right away via the notes PATCH endpoint, then the full space is
 * re-fetched to sync the item counts and the items' checkboxes. The
 * checkbox reflects the stored value (it is not optimistic), so a failed
 * update leaves it unchanged and the user can retry by toggling it again
 */
const noteCanBeComplete = computed<boolean>({
  get: () => props.note.canBeComplete,
  set: async (value) => {
    const spaceId = activeSpace.value?.id;
    if (!spaceId) {
      return;
    }

    await containerLoading.track(async () => {
      const result = await notesStore.update(spaceId, props.note.id, {
        canBeComplete: value,
      });

      if (!result.ok) {
        return;
      }

      await refreshInject?.();
    });
  },
});

/**
 * Block repeated name saves while the container reports the pending request.
 */
const isNameSaving = shallowRef(false);

/**
 * Save the note name immediately and refresh authoritative space data.
 *
 * @description
 * An empty value clears the name. A failed save restores the entered draft
 * after loading ends, provided the request was not cancelled and this is
 * still the same note in the same active space.
 *
 * @param value - New, already trimmed name value.
 */
async function onNameSave(value: string) {
  const spaceId = activeSpace.value?.id;
  const noteId = props.note.id;
  if (!spaceId || isNameSaving.value) {
    return;
  }

  isNameSaving.value = true;
  let shouldRestoreDraft = false;

  try {
    await containerLoading.track(async () => {
      const result = await notesStore.update(spaceId, noteId, {
        name: value.length > 0 ? value : null,
      });
      if (!result.ok) {
        shouldRestoreDraft =
          !result.error.cancelled && result.error.code !== 401;
        return;
      }

      await refreshInject?.();
    });
  } finally {
    isNameSaving.value = false;
  }

  if (shouldRestoreDraft) {
    await nextTick();
    if (activeSpace.value?.id === spaceId && props.note.id === noteId) {
      nameFieldRef.value?.startEditing(value);
    }
  }
}

/**
 * Start the note name edit mode via the dropdown option
 */
function editName() {
  nameFieldRef.value?.startEditing();
}

/**
 * Live-preview the dragged note position over this card
 *
 * @param event - Dragover event on the note card
 */
function onNoteCardDragover(event: DragEvent) {
  if (event.dataTransfer?.types.includes("Files")) {
    event.preventDefault();
    event.stopPropagation();
    isFileDragOver.value = !props.itemSelectionActive;
    return;
  }
  notesDnd?.onNoteDragover(props.note, event);
}

/**
 * Move the note with Alt + arrows (keyboard alternative to drag & drop)
 *
 * @description
 * Left/right move by one position, up/down by one grid row (the column
 * count is resolved inside the composable). The focus is restored on the
 * handle after the card is moved to its new position (the DOM node is
 * re-inserted by the reorder)
 *
 * @param event - Keydown event on the drag handle
 */
async function onDragHandleKeydown(event: KeyboardEvent) {
  if (!event.altKey) {
    return;
  }

  const direction: "up" | "down" | "left" | "right" | null =
    event.key === "ArrowUp"
      ? "up"
      : event.key === "ArrowDown"
        ? "down"
        : event.key === "ArrowLeft"
          ? "left"
          : event.key === "ArrowRight"
            ? "right"
            : null;
  if (direction === null) {
    return;
  }
  event.preventDefault();

  await notesDnd?.moveNote(props.note.id, direction);

  await nextTick();
  dragHandleRef.value?.focus();
}

/**
 * Duplicate the note and re-fetch the full space
 *
 * @description
 * The dropdown is closed right away — the notes list grows after the
 * refresh, the menu is no longer needed
 */
async function duplicateNote() {
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  noteDropdownRef.value?.toggle();

  await containerLoading.track(async () => {
    const result = await notesStore.duplicate(spaceId, props.note.id);
    if (!result.ok) {
      return;
    }

    await refreshInject?.();
  });
}

/**
 * Reset the dropdown to its outer actions when it closes.
 *
 * @param open - Current dropdown state
 */
function onDropdownOpenChange(open: boolean) {
  isDropdownOpen.value = open;
  if (!open) {
    dropdownView.value = "actions";
  }
}

/**
 * Copy or move the note to an existing notes space.
 *
 * @param targetSpaceId - Destination space id
 */
async function transferToSpace(targetSpaceId: SpaceBase["id"]) {
  const sourceSpaceId = activeSpace.value?.id;
  const operation =
    dropdownView.value === "copy" || dropdownView.value === "move"
      ? dropdownView.value
      : null;
  if (!(sourceSpaceId && operation && !isTransferPending.value)) {
    return;
  }

  selectedTargetId.value = targetSpaceId;
  const result = await notesStore[operation](
    sourceSpaceId,
    props.note.id,
    targetSpaceId,
  );

  if (!result.ok) {
    selectedTargetId.value = null;
    return;
  }

  toast.show({
    description: t(operation === "copy" ? "copy_success" : "move_success"),
    type: "success",
  });

  if (isDropdownOpen.value) {
    noteDropdownRef.value?.toggle();
  }

  if (operation === "move") {
    await refreshInject?.();
  }

  selectedTargetId.value = null;
}

/**
 * Store a copy preset or move intent and navigate to space creation.
 */
async function transferToNewSpace() {
  const operation =
    dropdownView.value === "copy" || dropdownView.value === "move"
      ? dropdownView.value
      : null;
  const sourceSpaceId = activeSpace.value?.id;
  if (!(operation && sourceSpaceId && !isTransferPending.value)) {
    return;
  }

  isNavigatingToCreate.value = true;
  if (operation === "copy") {
    creationStore.setPreset(toCreationPreset(props.note));
  } else {
    creationStore.setPostAction({
      data: {
        action: "moveNote",
        noteId: props.note.id,
        sourceSpaceId,
      } satisfies NotesCreationPostAction,
      type: SPACE_TYPES.NOTES,
    });
  }

  const navigationResult = await navigateTo({
    path: localePath(PATHS.CREATE),
    query: {
      type: SPACE_TYPES.NOTES,
    },
  });
  if (navigationResult === false) {
    creationStore.reset();
    isNavigatingToCreate.value = false;
  }
}

const isDeleteDialogOpen = shallowRef(false);
/**
 * Whether the note deletion request is in flight
 *
 * @description
 * Puts the delete dialog into the loading state (loader on the confirm button,
 * closing blocked) and blocks repeated confirmations until the delete +
 * refetch round trip is finished
 */
const isDeleting = shallowRef(false);

/**
 * Do notes get deleted without a confirmation dialog
 */
const isDeleteNotesWithoutConfirm = computed(
  () => notesFullSpace.value?.settings.deleteNotesWithoutConfirm === true,
);

/**
 * Delete the note and re-fetch the full space
 *
 * @description
 * The dialog stays open until the deletion finishes (see UiConfirmDialog),
 * then closes via the model. A repeated confirmation cannot start a second
 * deletion while the first one is still running. On failure it stays open, so
 * the user can retry the deletion
 */
async function deleteNote() {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isDeleting.value) {
    return;
  }

  isDeleting.value = true;

  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await notesStore.remove(spaceId, props.note.id);
    if (!result.ok) {
      return;
    }

    isDeleted = true;

    await refreshInject?.();
  });

  isDeleting.value = false;

  // Keep the dialog open so the user can retry the deletion
  if (!isDeleted) {
    return;
  }

  isDeleteDialogOpen.value = false;
  emit("removed");
}

/**
 * Delete the note — right away or via the confirmation dialog, depending on
 * the space's `deleteNotesWithoutConfirm` setting
 *
 * @description
 * The dropdown is closed right away — otherwise it would remain open behind
 * the dialog after the latter is dismissed
 */
function deleteNoteHandler() {
  noteDropdownRef.value?.toggle();

  if (isDeleteNotesWithoutConfirm.value) {
    deleteNote();
    return;
  }

  isDeleteDialogOpen.value = true;
}

/**
 * Route Delete from the open note menu to the note deletion flow.
 *
 * @description
 * The handled event is stopped before it reaches the active space's global
 * Delete listener. While another note operation is pending, the menu still
 * owns the key but ignores the repeated deletion request.
 *
 * @param event - Keydown event bubbling inside the note dropdown
 */
function onDropdownKeydown(event: KeyboardEvent) {
  if (
    event.key !== "Delete" ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return;
  }

  if (!requestDeleteFromMenu()) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
}

/**
 * Delete the note when its menu owns the active space's Delete shortcut.
 *
 * @return Whether the note menu owns the current Delete request
 */
function requestDeleteFromMenu(): boolean {
  if (!(isDropdownOpen.value || isDeleting.value)) {
    return false;
  }

  if (
    !isDropdownOpen.value ||
    isTransferPending.value ||
    isPaletteSaving.value ||
    isDeleting.value
  ) {
    return true;
  }

  globalThis.betterActionLogger?.add("note.delete.request");
  deleteNoteHandler();

  return true;
}

/**
 * Reveal recording drafts and remeasure the expanded note after UI changes.
 *
 * @description
 * The child reports layout-changing state, not each timer or meter update.
 * Waiting for the DOM keeps accordion and masonry measurements current.
 *
 * @return Completion of the updated note layout measurement.
 */
async function onRecordingsResize() {
  recordingsStore.updateDestination(props.note.id, props.note.spaceId);
  if (
    recordingsStore.records.some((record) => record.noteId === props.note.id)
  ) {
    isItemsExpanded.value = true;
  }
  await nextTick();
  recalculateAccordionHeight();
}
function enqueueFiles(files: File[]) {
  if (props.itemSelectionActive || files.length === 0) {
    return;
  }
  globalThis.betterActionLogger?.add("noteItem.attach");
  isItemsExpanded.value = true;
  const media = files.filter((file) =>
    [
      "image",
      "video",
    ].includes(getItemType(file.type)),
  );
  const other = files.filter(
    (file) =>
      ![
        "image",
        "video",
      ].includes(getItemType(file.type)),
  );
  if (media.length > 0) {
    closeMediaReview();
    reviewFiles.value = media;
  }
  if (other.length > 0) {
    uploadsStore.enqueue(
      other,
      createUploadTarget({
        noteId: props.note.id,
        spaceId: props.note.spaceId,
      }),
    );
  }
}
useEventListener(noteRootRef, "drop", (event: DragEvent) => {
  if (!event.dataTransfer?.types.includes("Files")) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  isFileDragOver.value = false;
  enqueueFiles([
    ...event.dataTransfer.files,
  ]);
});
useEventListener(noteRootRef, "dragleave", (event: DragEvent) => {
  if (
    !(
      event.relatedTarget instanceof Node &&
      noteRootRef.value?.contains(event.relatedTarget)
    )
  ) {
    isFileDragOver.value = false;
  }
});
useEventListener(addItemFormRef, "paste", (event: ClipboardEvent) => {
  const files = [
    ...(event.clipboardData?.files ?? []),
  ];
  if (files.length > 0) {
    event.preventDefault();
    enqueueFiles(files);
  }
});
watch(
  () => noteUploads.value.length,
  async () => {
    await nextTick();
    recalculateAccordionHeight();
  },
);

watch(
  () => [
    noteUploadsStore.destinationNoteId,
    props.note.id,
  ],
  async () => {
    if (noteUploadsStore.destinationNoteId !== props.note.id) {
      return;
    }
    await nextTick();
    if (noteUploadsStore.destinationNoteId !== props.note.id) {
      return;
    }
    noteRootRef.value?.focus({
      preventScroll: true,
    });
    noteRootRef.value?.scrollIntoView({
      behavior: reducedMotion.value ? "auto" : "smooth",
      block: "center",
    });
    noteUploadsStore.destinationNoteId = null;
  },
  {
    immediate: true,
  },
);

const textColorDefault = computed(() => `var(--plt-${palette}-text-default)`);
const noteBorderColor = computed(
  () => `var(--plt-${controlPalette.value}-border-default)`,
);
const headerBackground = computed(
  () => `var(--plt-${controlPalette.value}-bg-default)`,
);
const headerTextColor = computed(
  () => `var(--plt-${controlPalette.value}-text-default)`,
);
</script>

<style scoped>
.note {
  position: relative;

  display: flex;
  flex-direction: column;

  height: fit-content;
  padding: 0 0 var(--s-6);

  color: v-bind(textColorDefault);
  background: var(--surface-default);
  border: var(--s-1) solid v-bind(noteBorderColor);

  border-radius: var(--s-7);

  &.selected {
    --loader-outline-width: var(--s-2);

    cursor: default;
  }

  .file_drop_outline {
    position: absolute;
    inset: calc((var(--s-3) + var(--outline-1)) * -1);

    width: calc(100% + (var(--s-3) + var(--outline-1)) * 2);
    height: calc(100% + (var(--s-3) + var(--outline-1)) * 2);

    pointer-events: none;

    rect {
      x: calc(var(--outline-1) / 2);
      y: calc(var(--outline-1) / 2);
      width: calc(100% - var(--outline-1));
      height: calc(100% - var(--outline-1));
      rx: calc(var(--s-7) + var(--s-3));

      fill: none;
      stroke: white;
      stroke-width: var(--outline-1);
      stroke-dasharray: var(--s-5) var(--s-3);
    }

    .file_drop_gradient {
      width: 100%;
      height: 100%;

      background: conic-gradient(
        from var(--loader-angle),
        var(--loader-color-1),
        var(--loader-color-2),
        var(--loader-color-1)
      );

      animation: loading_outline_spin 1.5s linear infinite;

      @media (prefers-reduced-motion: reduce) {
        animation: none;
      }
    }
  }
  .attach_files {
    margin-top: var(--s-3);
  }
  .pending_upload {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    margin: var(--s-5) var(--s-6);
    button {
      display: flex;
      gap: var(--s-5);
      align-items: center;
      padding: var(--s-3);
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
      background: transparent;
      border: none;
      span {
        overflow-wrap: anywhere;
      }
      small {
        display: block;
        opacity: 0.75;
      }
    }
  }

  .drag_controls {
    display: flex;
    justify-content: center;
    padding: var(--s-6) 0 var(--s-3);
  }

  .drag_handle {
    align-self: center;

    width: var(--s-16);
    min-height: var(--s-9);
    height: var(--s-9);

    cursor: grab;

    &:active {
      cursor: grabbing;
    }
  }

  .drag_controls,
  header {
    color: v-bind(headerTextColor);
    background: v-bind(headerBackground);
    border-start-start-radius: calc(var(--s-7) - var(--s-1));
    border-start-end-radius: calc(var(--s-7) - var(--s-1));
  }

  header {
    display: flex;
    gap: var(--s-5);
    align-items: flex-start;
    justify-content: space-between;

    padding: var(--s-6) var(--s-6) var(--s-5);

    .note_name {
      flex: 1;
      min-height: 1lh;
    }

    .completion_count {
      flex-shrink: 0;
      line-height: var(--s-11);
      white-space: nowrap;
    }

    .header_controls {
      display: flex;
      flex-shrink: 0;
      gap: var(--s-3);
      align-items: center;
    }
  }

  .drag_controls + header {
    padding-top: 0;
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }

  .palette_options {
    display: flex;
    flex-direction: column;
    gap: var(--s-5);
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .note_menu {
    .dropdown_heading {
      padding: var(--s-3);
    }
  }

  .header_divider {
    width: calc(100% + var(--s-1) * 2);
    margin-block: 0 var(--s-5);
    margin-inline: calc(var(--s-1) * -1);
  }

  h3 {
    overflow-wrap: anywhere;
    cursor: text;

    color: v-bind(headerTextColor);
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    overflow: auto;
  }

  form {
    flex-shrink: 0;

    margin-inline: var(--s-6);
    margin-bottom: var(--s-5);
    border-radius: var(--br-1);
  }

  .controls {
    width: 100%;
    padding-inline: var(--s-6);
  }

  &.selection_active {
    header {
      padding-inline-start: calc(var(--s-6) + var(--s-10) + var(--s-5));
    }

    .note_selection {
      position: absolute;
      inset: var(--s-0);
      z-index: 1;

      align-items: flex-start;

      width: 100%;
      max-width: none;
      padding: var(--s-6);

      cursor: pointer;
      border-radius: inherit;

      :deep(.box) {
        border-color: v-bind(headerTextColor);
      }
    }
  }

  /* The dragged card collapses into a placeholder: the content is hidden
     entirely, so the height shrinks naturally to the handle (fit-content,
     no explicit height). Kept after the plain selectors — its nested
     selectors are more specific */
  &.dragging {
    header,
    ul,
    .controls {
      display: none;
    }
  }
}
</style>
