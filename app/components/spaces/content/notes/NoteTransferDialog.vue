<template>
  <UiDialog
    v-if="!creationStore.isOpen"
    :close-action-log="`${action}.close`"
    :is-loading="props.pending"
    :model-value="true"
    @cancel="emit('close')"
  >
    <template #header="{ titleId }">
      <h2 :id="titleId">
        {{
          t(props.sourceNoteId ? `items.${props.operation}` : props.operation)
        }}
      </h2>
    </template>
    <div class="form">
      <SpaceTransferFields
        v-model="destination"
        :create-action-log="`${action}.createSpace`"
        :operation="props.operation"
        :options="destinations"
        :pending="props.pending"
        @create="emit('create')"
      />
      <template v-if="props.sourceNoteId && destination">
        <p
          role="status"
          v-if="isLoading"
        >
          {{ t("loading") }}
        </p>
        <UiButton
          no-background
          v-else-if="hasFailed"
          :data-action-log="`${action}.retry`"
          @click="retry++"
        >
          {{ t("retry") }}
        </UiButton>
        <UiSelect
          label-visible
          listbox-fixed
          required
          v-else-if="notes.length"
          v-model="note"
          :disabled="props.pending"
          :label="t('note')"
          :options="notes"
          :placeholder="t('selectNote')"
        />
        <p
          role="status"
          v-else
        >
          {{ t("empty") }}
        </p>
      </template>
    </div>
    <template #actions>
      <UiButton
        no-background
        :data-action-log="`${action}.cancel`"
        :disabled="props.pending"
        @click="emit('close')"
      >
        {{ $t("action.cancel") }}
      </UiButton>
    </template>
    <template #primary-action>
      <UiButton
        v-if="destinations.length"
        :data-action-log="action"
        :disabled="!destination || Boolean(props.sourceNoteId && !note)"
        :is-loading="props.pending"
        @click="confirm"
      >
        {{ t("confirm") }}
      </UiButton>
    </template>
  </UiDialog>
</template>

<i18n
  lang="json"
  src="./NoteTransferDialog.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, shallowRef, watch } from "vue";
import { useI18n } from "#imports";

import type { TransferOperation } from "~/components/spaces/types.js";
import type { UiSelectOption } from "~/components/ui/Select/types.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useSpacesStore from "~/stores/spaces/index.js";

import useNotesFullSpace from "~/composables/useNotesFullSpace.js";

import SpaceTransferFields from "~/components/spaces/SpaceTransferFields.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const props = defineProps<{
  /**
   * Source entity and selection scope for action logging.
   */
  entity: "note" | "note.selection" | "noteItem" | "noteItem.selection";
  /**
   * Transfer requested in the source menu.
   */
  operation: TransferOperation;
  /**
   * Keep the dialog locked until the mutation finishes.
   */
  pending: boolean;
  /**
   * Exclude this note when transferring items. Omit for whole notes.
   */
  sourceNoteId?: string;
}>();
const emit = defineEmits<{
  close: [];
  create: [];
  toSpace: [
    spaceId: string,
  ];
  toNote: [
    spaceId: string,
    noteId: string,
  ];
}>();

const { t } = useI18n({
  useScope: "local",
});
const { t: globalT } = useI18n({
  useScope: "global",
});
const spaces = useSpacesStore();
const creationStore = useSpaceCreationStore();
const source = useNotesFullSpace();
const action = computed(() => `${props.entity}.${props.operation}`);
const destinations = computed(() =>
  spaces.spaces
    .filter(
      (space) =>
        space.type === SPACE_TYPES.NOTES &&
        // Moving items between notes within this space is still editing it.
        (!space.archivedAt || space.id === source.value?.id) &&
        (props.sourceNoteId || space.id !== source.value?.id),
    )
    .map((space, index) => {
      const name = space.name || `${globalT("spaces.untitled")} ${index + 1}`;
      return {
        id: space.id,
        name:
          space.id === source.value?.id
            ? t("current", {
                name,
              })
            : name,
      };
    }),
);
const destination = shallowRef<UiSelectOption | null>(
  destinations.value[0] ?? null,
);
const note = shallowRef<UiSelectOption | null>(null);
const notes = shallowRef<UiSelectOption[]>([]);
const isLoading = shallowRef(false);
const hasFailed = shallowRef(false);
const retry = shallowRef(0);

// A late response must never populate another space's note picker.
watch(
  [
    destination,
    retry,
  ],
  async ([space], _, onCleanup) => {
    note.value = null;
    notes.value = [];
    isLoading.value = false;
    hasFailed.value = false;
    if (!(props.sourceNoteId && space)) {
      return;
    }

    let values = source.value?.values ?? [];
    if (space.id !== source.value?.id) {
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      isLoading.value = true;
      const result = await spaces.getFull(space.id, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) {
        return;
      }
      isLoading.value = false;
      if (!result.ok || result.data.type !== SPACE_TYPES.NOTES) {
        hasFailed.value = true;
        return;
      }
      values = result.data.values;
    }

    notes.value = values
      .filter(({ id }) => id !== props.sourceNoteId)
      .map(({ id, name }, index) => ({
        id,
        name: name || `${globalT("spaces.untitled")} ${index + 1}`,
      }));
  },
  {
    immediate: true,
  },
);

/**
 * Submit only a complete destination for the requested entity.
 */
function confirm() {
  if (!destination.value || props.pending) {
    return;
  }
  if (!props.sourceNoteId) {
    emit("toSpace", destination.value.id);
  } else if (note.value) {
    emit("toNote", destination.value.id, note.value.id);
  }
}
</script>

<style scoped>
.form {
  display: grid;
  gap: var(--s-5);
  min-width: 0;
}
</style>
