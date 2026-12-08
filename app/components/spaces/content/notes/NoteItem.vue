<template>
  <li
    :class="{
      actionsOpen: isActionsOpen,
      noComplete: !props.canBeComplete,
      selection_active: props.selectionActive,
    }"
    :data-tutorial-target="NOTES_TUTORIAL_TARGETS.ITEM_ROW"
  >
    <UiCheckbox
      class="item_selection"
      data-action-log="noteItem.selection.toggle"
      v-if="props.selectionActive"
      v-model="selectionState"
      :aria="{
        label: t('actions.select_item', {
          value:
            props.noteItem.value ||
            props.noteItem.file?.name ||
            t('item_entity'),
        }),
      }"
      :label-visible="false"
      :palette="props.palette"
    />

    <UiCheckbox
      data-action-log="noteItem.complete.toggle"
      style="padding: 0;"
      v-else-if="props.canBeComplete"
      v-model="completeState"
      :aria="{
        label:
          props.noteItem.value || props.noteItem.file?.name || t('item_entity'),
      }"
      :fit-content="true"
      :label-visible="false"
      :palette="props.palette"
      @toggle="checkboxToggleHandler"
    />

    <span
      aria-hidden="true"
      class="bullet"
      v-else
    />

    <span
      class="item_selection_text"
      v-if="props.selectionActive"
      :class="{
        completed: props.noteItem.complete,
      }"
    >
      {{ props.noteItem.value || props.noteItem.file?.name }}
    </span>

    <div
      class="item_content"
      v-if="!props.selectionActive"
    >
      <UiEditableField
        class="item_field"
        v-if="!props.selectionActive"
        ref="itemFieldRef"
        :class="{
          without_caption: props.noteItem.file && !props.noteItem.value,
        }"
        :confirm-delete="false"
        :entity-label="t('item_entity')"
        :is-loading="isValueSaving"
        :offer-delete-on-empty="!props.noteItem.file"
        :value="props.noteItem.value"
        @delete="requestDeleteNoteItem"
        @edit-start="onEditStart"
        @save="onValueSave"
      >
        <span
          class="item_text"
          :class="{
            completed: completeState,
          }"
        >
          <template
            v-for="(segment, index) in textSegments"
            :key="index"
          >
            <a
              class="text_link"
              data-action-log="noteItem.link.open"
              rel="noopener noreferrer"
              target="_blank"
              v-if="segment.href"
              :href="segment.href"
              @click.stop
              >{{
                segment.value
              }}</a
            >
            <template v-else-if="segment.value.trim()"
              >{{ segment.leadingWhitespace
              }}<button
                data-action-log="noteItem.edit"
                type="button"
              >
                {{ segment.value.trim() }}
              </button>{{ segment.trailingWhitespace }}</template
            >
            <template v-else>{{ segment.value }}</template>
          </template>
        </span>
      </UiEditableField>
      <NoteItemFile
        v-if="props.noteItem.file"
        :key="props.noteItem.file.id"
        :file="props.noteItem.file"
        :type="props.noteItem.type"
        @open="emit('mediaOpen')"
        @resize="emit('contentResize')"
      />
    </div>

    <UiButton
      class="delete_action"
      data-action-log="noteItem.delete.request"
      palette="red"
      v-if="!props.selectionActive"
      :aria-label="t('actions.delete_item')"
      :icon="{
        icon: 'delete',
        fixedState: true,
        palette: 'red',
        scale: 0.8,
        state: 'active',
      }"
      :is-loading="isDeleting"
      :no-background="true"
      :no-border="true"
      :size="'--s-10'"
      :square="true"
      :use-thematic-palette="false"
      @click="requestDeleteNoteItem"
    />

    <UiDropdown
      class="item_actions"
      v-if="!props.selectionActive"
      ref="noteDropdownRef"
      v-model:open="isActionsOpen"
      :align="'right'"
      :is-loading="isTransferPending || copying !== null"
      @keydown="onDropdownKeydown"
      @open-change="onDropdownOpenChange"
    >
      <template #trigger="{ open, panelId, toggle }">
        <UiButton
          aria-haspopup="true"
          data-action-log="noteItem.menu.toggle"
          :aria-controls="panelId"
          :aria-expanded="open"
          :aria-label="t('actions.menu')"
          :data-tutorial-target="NOTES_TUTORIAL_TARGETS.ITEM_MENU"
          :icon="{
            icon: 'more',
            scale: 0.8,
          }"
          :is-active="open"
          :no-background="true"
          :no-border="true"
          :palette="props.palette"
          :size="'--s-10'"
          :square="true"
          @click="toggle"
        />
      </template>

      <template v-if="dropdownView === 'actions'">
        <UiButton
          data-action-log="noteItem.clipboard.image.copy"
          v-if="canCopyImage"
          :content-align="'left'"
          :disabled="copying !== null"
          :icon="{
            icon: 'copy',
          }"
          :is-loading="copying === 'image'"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :wrap-text="true"
          @click="copyToClipboard('image')"
        >
          {{ t("actions.copy_image_clipboard") }}
        </UiButton>
        <UiButton
          data-action-log="noteItem.clipboard.text.copy"
          v-if="canCopyText"
          :content-align="'left'"
          :disabled="copying !== null"
          :icon="{
            icon: 'copy',
          }"
          :is-loading="copying === 'text'"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :wrap-text="true"
          @click="copyToClipboard('text')"
        >
          {{ t("actions.copy_text_clipboard") }}
        </UiButton>
        <UiLinkButton
          data-action-log="noteItem.download"
          download
          external
          no-prefetch
          v-if="props.noteItem.file"
          :content-align="'left'"
          :icon="{
            icon: 'download',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :to="FILE_ENDPOINTS.CONTENT(props.noteItem.file.id, true)"
          >{{
            t("action.download")
          }}</UiLinkButton
        >
        <UiButton
          data-action-log="noteItem.replace.open"
          v-if="props.noteItem.file"
          :content-align="'left'"
          :disabled="isReplacing"
          :icon="{
            icon: 'attach_file',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="chooseReplacement"
          >{{
            t("replace_file")
          }}</UiButton
        >
        <UiButton
          data-action-log="noteItem.edit"
          :content-align="'left'"
          :icon="{
            icon: 'edit',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="editItem()"
        >
          <span>{{ t("actions.edit_item") }}</span>
        </UiButton>

        <UiButton
          data-action-log="noteItem.duplicate"
          :content-align="'left'"
          :icon="{
            icon: 'copy',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="duplicateNoteItem"
        >
          <span>{{ t("actions.duplicate_item") }}</span>
        </UiButton>

        <UiButton
          data-action-log="noteItem.copy.open"
          :content-align="'left'"
          :icon="{
            icon: 'copy',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openTransfer('copy')"
        >
          <span>{{ t("actions.copy_to") }}</span>
        </UiButton>

        <UiButton
          data-action-log="noteItem.move.open"
          :content-align="'left'"
          :icon="{
            icon: 'move_item',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="openTransfer('move')"
        >
          <span>{{ t("actions.move_to") }}</span>
        </UiButton>

        <UiButton
          data-action-log="noteItem.delete.request"
          palette="red"
          :content-align="'left'"
          :icon="{
            icon: 'delete',
            fixedState: true,
            palette: 'red',
            state: 'active',
          }"
          :is-loading="isDeleting"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          :use-thematic-palette="false"
          @click="requestDeleteNoteItem"
        >
          <span>{{ t("actions.delete_item") }}</span>
        </UiButton>
      </template>

      <template v-else-if="dropdownView === 'spaces'">
        <UiButton
          :content-align="'left'"
          :data-action-log="`noteItem.${transferOperation}.space.back`"
          :icon="{
            icon: 'arrow_back',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="backToActions"
        >
          {{ $t("action.back") }}
        </UiButton>

        <strong class="dropdown_heading">{{ transferSpaceHeading }}</strong>

        <UiDivider :thickness="'--s-1'" />

        <UiButton
          :content-align="'left'"
          :data-action-log="`noteItem.${transferOperation}.createSpace`"
          :icon="{
            icon: 'add',
          }"
          :no-background="true"
          :size="'--s-13'"
          @click="transferToNewSpace"
        >
          {{ t("actions.create_space") }}
        </UiButton>

        <UiButton
          v-for="space in transferSpaces"
          :key="space.id"
          :aria-label="
            space.id === activeSpaceId
              ? t('current_space_a11y', {
                  name: space.name ?? t('untitled_space'),
                })
              : undefined
          "
          :content-align="'left'"
          :data-action-log="`noteItem.${transferOperation}.space.select`"
          :is-active="space.id === activeSpaceId"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="selectSpace(space.id)"
        >
          <span
            class="space_target"
            :class="{
              current: space.id === activeSpaceId,
            }"
          >
            <UiIcon
              icon="chevron_right"
              v-if="space.id === activeSpaceId"
            />
            {{ space.name ?? t("untitled_space") }}
          </span>
        </UiButton>
      </template>

      <template v-else>
        <UiButton
          :content-align="'left'"
          :data-action-log="`noteItem.${transferOperation}.back`"
          :icon="{
            icon: 'arrow_back',
          }"
          :no-background="true"
          :no-border="true"
          :size="'--s-13'"
          @click="backToSpaces"
        >
          {{ $t("action.back") }}
        </UiButton>

        <strong class="dropdown_heading">
          {{
            t("notes_in_space", {
              name: selectedSpaceName,
            })
          }}
        </strong>

        <UiDivider :thickness="'--s-1'" />

        <p
          class="empty_targets"
          v-if="targetNotes.length === 0"
        >
          {{ t("no_target_notes") }}
        </p>

        <template v-else>
          <UiButton
            v-for="note in targetNotes"
            :key="note.id"
            :content-align="'left'"
            :data-action-log="`noteItem.${transferOperation}`"
            :no-background="true"
            :no-border="true"
            :size="'--s-13'"
            @click="transferToNote(note.id)"
          >
            {{ note.name ?? t("untitled_note") }}
          </UiButton>
        </template>
      </template>
    </UiDropdown>

    <input
      class="a11y_visible"
      tabindex="-1"
      type="file"
      v-if="props.noteItem.file && !props.selectionActive"
      ref="replacementInputRef"
      :aria-label="t('replace_file')"
      @cancel="replacementTarget = null"
      @change="onReplacementChosen"
    >

    <UiConfirmDialog
      confirm-action-log="noteItem.delete.confirm"
      type="danger"
      v-model="isDeleteDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="
        t('delete_confirm_description', {
          value: props.noteItem.value,
        })
      "
      :is-loading="isDeleting"
      :title="t('delete_confirm_title')"
      @confirm="deleteNoteItem"
    />
  </li>
</template>

<i18n
  lang="json"
  src="./NoteItem.locales.json"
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
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { navigateTo, useI18n, useLocalePath } from "#imports";

import type { NotesCreationPostAction } from "~/components/spaces/creation/notes/types.js";
import type { AutoGeneratedPalettes } from "~/types/color/autoGeneratedPalettes.js";
import type { UploadTarget } from "~/types/uploads.js";
import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type {
  NoteBase,
  NoteBaseWithItems,
} from "~~/shared/types/spaces/values/notes/index.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import PATHS from "~/constants/app/paths.js";
import { NOTES_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/notes.js";
import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";
import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import abortable from "~/utils/fetch/abortable.js";
import copyImage from "~/utils/media/copyImage.js";
import parseTextLinks from "~/utils/spaces/values/notes/items/parseTextLinks.js";
import toCreationPreset from "~/utils/spaces/values/notes/items/toCreationPreset.js";
import createUploadTarget from "~/utils/spaces/values/notes/uploads/createTarget.js";
import readUploadTarget from "~/utils/spaces/values/notes/uploads/readTarget.js";

import useRequestsStore from "~/stores/requests.js";
import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useSpacesStore from "~/stores/spaces/index.js";
import useNoteItemsStore from "~/stores/spaces/values/notes/items/noteItems.js";
import useUploadsStore from "~/stores/uploads/index.js";

import useActiveSpace from "~/composables/useActiveSpace.js";
import useContainerLoading from "~/composables/useContainerLoading.ts";
import useNotesFullSpace from "~/composables/useNotesFullSpace.js";
import useSafeFetch from "~/composables/useSafeFetch.js";
import useToast from "~/composables/useToast.js";

import { ActiveSpaceDeleteActionRegistrationKey } from "~/components/spaces/provideInject.js";
import { notesRefreshKey } from "./provideInject.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiCheckbox from "~/components/ui/Checkbox/UiCheckbox.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiDropdown from "~/components/ui/Dropdown/UiDropdown.vue";
import UiEditableField from "~/components/ui/EditableField/UiEditableField.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";
import NoteItemFile from "./NoteItemFile.vue";

const { t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();

const props = defineProps<{
  canBeComplete: NoteBase["canBeComplete"];
  noteId: NoteBase["id"];
  noteItem: NoteItemBase;
  palette: AutoGeneratedPalettes;
  selected: boolean;
  selectionActive: boolean;
}>();

const emit = defineEmits<{
  /**
   * Notify the parent when inline editing can change the accordion height.
   *
   * @description
   * The parent recalculates its content after the editor is focused.
   */
  editStart: [];
  mediaOpen: [];
  reviewReplacement: [
    file: File,
    target: UploadTarget,
  ];
  contentResize: [];

  /**
   * The note item was deleted — the parent has to restore focus
   */
  removed: [];

  /**
   * The selection checkbox changed for this note item
   */
  selectionToggle: [
    selected: boolean,
  ];
}>();

const selectionState = computed({
  get: () => props.selected,
  set: (selected: boolean) => emit("selectionToggle", selected),
});

const refreshInject = inject(notesRefreshKey);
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
});

const activeSpace = useActiveSpace();
const activeSpaceId = computed(() => activeSpace.value?.id ?? null);

const containerLoading = useContainerLoading();

const noteItemsStore = useNoteItemsStore();
const spacesStore = useSpacesStore();
const creationStore = useSpaceCreationStore();
const toast = useToast();
const uploadsStore = useUploadsStore();
const requests = useRequestsStore();
const request = useSafeFetch();
const { spaces } = storeToRefs(spacesStore);

const replacementInputRef = useTemplateRef<HTMLInputElement>(
  "replacementInputRef",
);
/**
 * Capture the attachment identity visible when the native picker opens.
 */
let replacementTarget: UploadTarget | null = null;

/**
 * Keep one replacement pending until it finishes or is cancelled.
 */
const isReplacing = computed(() =>
  uploadsStore.tasks.some(
    (task) =>
      task.status !== "complete" &&
      readUploadTarget(task.target)?.replacement?.itemId === props.noteItem.id,
  ),
);

/**
 * Choose one new original while retaining the visible attachment.
 */
function chooseReplacement() {
  if (
    !(props.noteItem.file && activeSpaceId.value) ||
    props.selectionActive ||
    isReplacing.value
  ) {
    return;
  }
  replacementTarget = createUploadTarget({
    noteId: props.noteId,
    spaceId: activeSpaceId.value,
    replacement: {
      itemId: props.noteItem.id,
      fileId: props.noteItem.file.id,
    },
  });
  isActionsOpen.value = false;
  replacementInputRef.value?.click();
}

/**
 * Queue a replacement without changing the item's existing content.
 *
 * @param event - Native single-file picker result
 */
function onReplacementChosen(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  const target = replacementTarget;
  input.value = "";
  replacementTarget = null;
  if (!(file && target) || props.selectionActive || isReplacing.value) {
    return;
  }
  globalThis.betterActionLogger?.add("noteItem.replace");
  if (
    (file.type.startsWith("image/") && file.type !== "image/svg+xml") ||
    file.type.startsWith("video/")
  ) {
    emit("reviewReplacement", file, target);
    return;
  }
  uploadsStore.enqueue(
    [
      file,
    ],
    target,
  );
}

const itemFieldRef =
  useTemplateRef<InstanceType<typeof UiEditableField>>("itemFieldRef");

const textSegments = computed(() =>
  parseTextLinks(props.noteItem.value).map((segment) => ({
    ...segment,
    leadingWhitespace: segment.value.slice(
      0,
      segment.value.length - segment.value.trimStart().length,
    ),
    trailingWhitespace: segment.value.slice(segment.value.trimEnd().length),
  })),
);

const isValueSaving = shallowRef(false);
const completeState = shallowRef(props.noteItem.complete);

const borderColorFocus = computed(
  () => `var(--plt-${props.palette}-border-focus)`,
);

type TransferOperation = "copy" | "move";

const dropdownView = shallowRef<"actions" | "notes" | "spaces">("actions");
const isActionsOpen = shallowRef(false);
const transferOperation = shallowRef<TransferOperation | null>(null);
const targetNotes = shallowRef<NoteBaseWithItems[]>([]);
const selectedSpaceId = shallowRef<SpaceBase["id"] | null>(null);
const selectedTargetNoteId = shallowRef<NoteBase["id"] | null>(null);
const isTargetSpaceLoading = shallowRef(false);
const isNavigatingToCreate = shallowRef(false);
const isTransferPending = computed(
  () =>
    isTargetSpaceLoading.value ||
    selectedTargetNoteId.value !== null ||
    isNavigatingToCreate.value,
);
const transferSpaceHeading = computed(() =>
  transferOperation.value === "move"
    ? t("move_to_space_heading")
    : t("copy_to_space_heading"),
);
const transferSpaces = computed(() =>
  spaces.value.filter((space) => space.type === SPACE_TYPES.NOTES),
);
const selectedSpaceName = computed(() => {
  const space = spaces.value.find(({ id }) => id === selectedSpaceId.value);
  return space?.name ?? t("untitled_space");
});

const canCopyImage = computed(
  () => props.noteItem.type === "image" && props.noteItem.file !== null,
);
const canCopyText = computed(
  () =>
    (props.noteItem.type === "text" || props.noteItem.type === "image") &&
    props.noteItem.value.trim().length > 0,
);
// One item owns one clipboard operation; replacing its content cancels that work.
const copying = shallowRef<"image" | "text" | null>(null);
let clipboardController: AbortController | null = null;

/**
 * Release pending original loading and silence feedback from obsolete content.
 */
function cancelClipboard() {
  clipboardController?.abort();
  clipboardController = null;
  copying.value = null;
}

watch(
  [
    () => props.noteId,
    () => props.noteItem.id,
    () => props.noteItem.file?.id,
    () => props.noteItem.type,
    () => props.noteItem.value,
    () => props.selectionActive,
    activeSpaceId,
    () => requests.isBlocked,
  ],
  cancelClipboard,
  {
    flush: "sync",
  },
);
onBeforeUnmount(cancelClipboard);

/**
 * Copy an item's text or original image without changing its content.
 *
 * @description
 * Start clipboard writing in the click stack, even when image bytes still need
 * loading. The lazy loader uses the session-aware API wrapper and shares the
 * conversion's cancellation boundary. Native clipboard writes cannot be undone.
 *
 * @param kind - Separate clipboard representation explicitly chosen by the user.
 * @return Completion of the operation and its localized feedback.
 */
async function copyToClipboard(kind: "image" | "text") {
  if (
    copying.value !== null ||
    isTransferPending.value ||
    requests.isBlocked ||
    props.selectionActive ||
    !(kind === "image" ? canCopyImage.value : canCopyText.value)
  ) {
    return;
  }
  const file = props.noteItem.file;
  const value = props.noteItem.value;
  const controller = new AbortController();
  clipboardController = controller;
  const signal = AbortSignal.any([
    controller.signal,
    requests.getSignal(),
  ]);
  copying.value = kind;
  try {
    if (kind === "image" && file) {
      await copyImage(async (sourceSignal) => {
        const result = await request<Blob>(
          FILE_ENDPOINTS.CONTENT(file.id),
          {
            responseType: "blob",
            signal: sourceSignal,
          },
          {
            onError: "silent",
          },
        );
        if (!result.ok) {
          if (result.error.cancelled || result.error.code === 401) {
            controller.abort();
          }
          throw new Error("Image original unavailable");
        }
        return result.data;
      }, signal);
    } else {
      if (!navigator.clipboard?.writeText) {
        throw new DOMException(
          "Text clipboard unavailable",
          "NotSupportedError",
        );
      }
      await abortable(() => navigator.clipboard.writeText(value), signal);
    }
    if (!signal.aborted) {
      isActionsOpen.value = false;
      toast.show({
        type: "success",
        description: t(`clipboard.${kind}_copied`),
      });
    }
  } catch (error) {
    if (!signal.aborted) {
      const key =
        error instanceof DOMException && error.name === "NotSupportedError"
          ? `${kind}_unavailable`
          : error instanceof DOMException &&
              (error.name === "NotAllowedError" ||
                error.name === "SecurityError")
            ? "denied"
            : "failed";
      toast.show({
        type: "error",
        description: t(`clipboard.${key}`),
      });
    }
  } finally {
    controller.abort();
    if (clipboardController === controller) {
      clipboardController = null;
      copying.value = null;
    }
  }
}

/**
 * Update the note item's complete state and re-fetch the full space
 *
 * @description
 * The full entity is re-fetched after the update (no optimistic local
 * changes), so the local checkbox state is synced from the fresh data. The
 * checkbox flips itself before the request, so on failure its state is rolled
 * back to the stored one — the user can retry by toggling it again
 */
async function checkboxToggleHandler(state: boolean) {
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  await containerLoading.track(async () => {
    const result = await noteItemsStore.update(
      spaceId,
      props.noteId,
      props.noteItem.id,
      {
        complete: state,
      },
    );

    if (!result.ok) {
      completeState.value = props.noteItem.complete;
      return;
    }

    await refreshInject?.();
  });
}

/**
 * Update the note item's text and re-fetch the full space
 *
 * @description
 * The full entity is re-fetched after the update (no optimistic local
 * changes). An empty caption is allowed for a file item; an empty text item
 * discards its edit instead. On failure the edit mode is
 * re-entered with the entered text, so the user can retry without retyping
 *
 * @param value - New (already trimmed) value text
 */
async function onValueSave(value: string) {
  if (isValueSaving.value || (value.length === 0 && !props.noteItem.file)) {
    return;
  }

  const spaceId = activeSpace.value?.id;
  const noteId = props.noteId;
  const itemId = props.noteItem.id;
  if (!spaceId) {
    return;
  }

  isValueSaving.value = true;
  let shouldRestoreDraft = false;
  try {
    await containerLoading.track(async () => {
      const result = await noteItemsStore.update(spaceId, noteId, itemId, {
        value,
      });
      if (!result.ok) {
        shouldRestoreDraft =
          !result.error.cancelled && result.error.code !== 401;
        return;
      }
      await refreshInject?.();
    });
  } finally {
    isValueSaving.value = false;
  }

  if (shouldRestoreDraft) {
    await nextTick();
    if (
      activeSpace.value?.id === spaceId &&
      props.noteId === noteId &&
      props.noteItem.id === itemId
    ) {
      itemFieldRef.value?.startEditing(value);
    }
  }
}

/**
 * Notify the parent that the inline editor is ready.
 *
 * @description
 * The parent recalculates the note's accordion content height.
 */
function onEditStart() {
  emit("editStart");
}

/**
 * Enter the value text edit mode (keyboard entry via the focused text)
 */
function startEditing() {
  itemFieldRef.value?.startEditing();
}

/**
 * Enter the value text edit mode via the dropdown option
 *
 * @description
 * Close the dropdown before focusing the inline text editor, including when
 * the entire item is a link and ordinary clicks open that link.
 */
function editItem() {
  noteDropdownRef.value?.toggle();
  startEditing();
}

/**
 * Duplicate the note item and re-fetch the full space
 *
 * @description
 * The dropdown is closed right away — the items list grows after the
 * refresh, the menu is no longer needed
 */
async function duplicateNoteItem() {
  const spaceId = activeSpace.value?.id;
  if (!spaceId) {
    return;
  }

  noteDropdownRef.value?.toggle();

  await containerLoading.track(async () => {
    const result = await noteItemsStore.duplicate(
      spaceId,
      props.noteId,
      props.noteItem.id,
    );
    if (!result.ok) {
      return;
    }

    await refreshInject?.();
  });
}

const noteDropdownRef =
  useTemplateRef<InstanceType<typeof UiDropdown>>("noteDropdownRef");

/**
 * Open the space picker for an item transfer operation.
 *
 * @param operation - Copy or move
 */
function openTransfer(operation: TransferOperation) {
  transferOperation.value = operation;
  dropdownView.value = "spaces";
}

/**
 * Return from target spaces to the note item actions.
 */
function backToActions() {
  transferOperation.value = null;
  dropdownView.value = "actions";
}

/**
 * Load and show notes from the selected space.
 *
 * @param spaceId - Selected space id
 */
async function selectSpace(spaceId: SpaceBase["id"]) {
  if (isTransferPending.value) {
    return;
  }

  if (spaceId === activeSpace.value?.id) {
    const currentNotes = notesFullSpace.value?.values ?? [];
    targetNotes.value = currentNotes.filter(({ id }) => id !== props.noteId);
    selectedSpaceId.value = spaceId;
    dropdownView.value = "notes";
    return;
  }

  isTargetSpaceLoading.value = true;
  const result = await spacesStore.getFull(spaceId);
  isTargetSpaceLoading.value = false;

  if (!(result.ok && result.data.type === SPACE_TYPES.NOTES)) {
    return;
  }

  targetNotes.value = result.data.values;
  selectedSpaceId.value = spaceId;
  dropdownView.value = "notes";
}

/**
 * Return from target notes to spaces.
 */
function backToSpaces() {
  targetNotes.value = [];
  selectedSpaceId.value = null;
  dropdownView.value = "spaces";
}

/**
 * Copy or move the item to an existing note.
 *
 * @param targetNoteId - Destination note id
 */
async function transferToNote(targetNoteId: NoteBase["id"]) {
  const sourceSpaceId = activeSpace.value?.id;
  const targetSpaceId = selectedSpaceId.value;
  const operation = transferOperation.value;
  if (
    !(sourceSpaceId && targetSpaceId && operation && !isTransferPending.value)
  ) {
    return;
  }

  selectedTargetNoteId.value = targetNoteId;
  const result = await noteItemsStore[operation](
    sourceSpaceId,
    props.noteId,
    props.noteItem.id,
    {
      targetNoteId,
      targetSpaceId,
    },
  );

  if (!result.ok) {
    selectedTargetNoteId.value = null;
    return;
  }

  toast.show({
    description: t(operation === "copy" ? "copy_success" : "move_success"),
    type: "success",
  });

  if (operation === "move" || targetSpaceId === sourceSpaceId) {
    await refreshInject?.();
  }

  selectedTargetNoteId.value = null;
  await nextTick();
  noteDropdownRef.value?.toggle();
}

/**
 * Store a copy preset or move intent and navigate to space creation.
 */
async function transferToNewSpace() {
  const operation = transferOperation.value;
  const sourceSpaceId = activeSpace.value?.id;
  if (!(operation && sourceSpaceId && !isTransferPending.value)) {
    return;
  }

  isNavigatingToCreate.value = true;
  if (operation === "copy") {
    creationStore.setPreset(toCreationPreset(props.noteItem));
  } else {
    creationStore.setPostAction({
      data: {
        action: "moveNoteItem",
        noteId: props.noteId,
        noteItemId: props.noteItem.id,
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

/**
 * Reset internal transfer navigation after the dropdown closes.
 *
 * @param open - Current dropdown state
 */
function onDropdownOpenChange(open: boolean) {
  if (open) {
    return;
  }

  dropdownView.value = "actions";
  transferOperation.value = null;
  targetNotes.value = [];
  selectedSpaceId.value = null;
  selectedTargetNoteId.value = null;
  isTargetSpaceLoading.value = false;
  isNavigatingToCreate.value = false;
}

const isDeleteDialogOpen = shallowRef(false);
/**
 * Whether the note item deletion request is in flight
 *
 * @description
 * Puts the delete dialog into the loading state (loader on the confirm button,
 * closing blocked) and blocks repeated confirmations until the delete +
 * refetch round trip is finished
 */
const isDeleting = shallowRef(false);

/**
 * Full active space (notes with their items and settings), `null`
 * while it is not loaded yet
 */
const notesFullSpace = useNotesFullSpace();

/**
 * Do note items get deleted without a confirmation dialog
 */
const isDeleteNoteItemsWithoutConfirm = computed(
  () => notesFullSpace.value?.settings.deleteNoteItemsWithoutConfirm === true,
);

/**
 * Delete the note item and re-fetch the full space
 *
 * @description
 * The dialog stays open until the deletion finishes (see UiConfirmDialog),
 * then closes via the model. A repeated confirmation cannot start a second
 * deletion while the first one is still running. On failure it stays open, so
 * the user can retry the deletion
 */
async function deleteNoteItem() {
  const spaceId = activeSpace.value?.id;
  if (!spaceId || isDeleting.value) {
    return;
  }

  isDeleting.value = true;

  let isDeleted = false;

  await containerLoading.track(async () => {
    const result = await noteItemsStore.remove(
      spaceId,
      props.noteId,
      props.noteItem.id,
    );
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
 * Request the deletion of the item — right away or via the confirmation
 * dialog, depending on the space's `deleteNoteItemsWithoutConfirm`
 * setting
 *
 * @description
 * Shared by the dropdown option and the Backspace request of the editable
 * field (the field itself does not confirm the deletion, see `confirmDelete`
 * on `UiEditableField`) — so the user is never asked to confirm twice
 */
function requestDeleteNoteItem() {
  if (isDeleteNoteItemsWithoutConfirm.value) {
    deleteNoteItem();

    return;
  }

  isDeleteDialogOpen.value = true;
}

/**
 * Route Delete from the open item menu to the item deletion flow.
 *
 * @description
 * The handled event is stopped before it reaches the active space's global
 * Delete listener. While another item operation is pending, the menu still
 * owns the key but ignores the repeated deletion request.
 *
 * @param event - Keydown event bubbling inside the item dropdown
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
 * Delete the item when its menu owns the active space's Delete shortcut.
 *
 * @return Whether the item menu owns the current Delete request
 */
function requestDeleteFromMenu(): boolean {
  if (!(isActionsOpen.value || isDeleting.value)) {
    return false;
  }

  if (!isActionsOpen.value || isTransferPending.value || isDeleting.value) {
    return true;
  }

  globalThis.betterActionLogger?.add("noteItem.delete.request");
  noteDropdownRef.value?.toggle();
  requestDeleteNoteItem();

  return true;
}

watch(
  () => props.noteItem.complete,
  (v, o) => {
    if (v !== o) {
      completeState.value = v;
    }
  },
);
</script>

<style scoped>
li {
  position: relative;

  display: flex;
  gap: var(--s-4);
  align-items: flex-start;

  margin-inline: var(--s-6);

  &:first-of-type {
    margin-top: var(--s-0);
  }
  &:last-of-type {
    margin-bottom: var(--s-5);
  }

  &.noComplete {
    padding-left: var(--s-3);
  }

  &.selection_active {
    min-height: var(--s-10);
    padding-left: 0;

    .item_selection {
      position: absolute;
      inset: calc(var(--s-2) * -1);
      z-index: 1;

      align-items: flex-start;

      width: calc(100% + var(--s-4));
      max-width: none;
      padding: var(--s-2);

      cursor: pointer;
      border-radius: var(--br-1);
    }
  }

  .bullet {
    flex-shrink: 0;
    width: var(--s-5);
    height: var(--s-5);
    margin-block: var(--s-5);
    border: var(--s-1) solid currentColor;
    border-radius: 50%;
  }

  .item_selection_text {
    flex: 1;
    min-width: 0;
    padding-left: calc(var(--s-10) + var(--s-4));
    overflow-wrap: anywhere;

    &.completed {
      text-decoration: line-through;
    }
  }

  .item_content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
  }

  .item_field {
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;

    &.without_caption:not([contenteditable]) {
      display: none;
    }

    button {
      display: inline;
      padding: 0;
      text-align: left;
      cursor: text;
      background-color: transparent;
      border: none;
    }

    a {
      cursor: pointer;
    }

    button,
    a {
      font: inherit;
      color: inherit;
      overflow-wrap: anywhere;

      &:focus-visible {
        outline: var(--outline-1) solid v-bind(borderColorFocus);
        outline-offset: var(--s-2);
        border-radius: var(--br-1);
      }
    }

    &.completed {
      text-decoration: line-through;

      button {
        text-decoration: inherit;
      }
    }
  }

  .delete_action {
    flex-shrink: 0;
  }

  .item_actions {
    flex-shrink: 0;

    .dropdown_heading,
    .empty_targets {
      padding: var(--s-3);
    }

    .dropdown_heading {
      display: -webkit-box;
      overflow: hidden;
      overflow-wrap: anywhere;
      line-clamp: 2;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }

    .space_target {
      display: flex;
      gap: var(--s-3);
      align-items: center;

      &.current {
        font-weight: 700;
      }
    }
  }

  @media (hover: hover) {
    .delete_action,
    .item_actions {
      pointer-events: none;
      opacity: 0;
      transition: var(--transition__0);
    }

    &:hover,
    &:focus-within,
    &.actionsOpen {
      .delete_action,
      .item_actions {
        pointer-events: auto;
        opacity: 1;
      }
    }

    .item_actions:has([data-tutorial-active="true"]) {
      pointer-events: auto;
      opacity: 1;
    }
  }
}
</style>
