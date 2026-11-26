<template>
  <p
    aria-live="polite"
    class="a11y_visible"
  >
    {{ t(movingMessageKey) }}
  </p>
</template>

<i18n
  lang="json"
  src="./index.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, onMounted } from "vue";
import { useI18n } from "#imports";

import type { SpaceBase } from "~~/shared/types/spaces/core.js";
import type { NotesCreationPostAction } from "./types.js";

import useNotesStore from "~/stores/spaces/values/notes/index.js";
import useNoteItemsStore from "~/stores/spaces/values/notes/items/noteItems.js";

import useToast from "~/composables/useToast.js";

const props = defineProps<{
  data: unknown;
  spaceId: SpaceBase["id"];
}>();

const emit = defineEmits<{
  completed: [
    sessionEnded: boolean,
  ];
}>();

const { t } = useI18n({
  useScope: "local",
});
const notesStore = useNotesStore();
const noteItemsStore = useNoteItemsStore();
const toast = useToast();

function isMoveNoteAction(data: unknown): data is Extract<
  NotesCreationPostAction,
  {
    action: "moveNote";
  }
> {
  if (!(typeof data === "object" && data)) {
    return false;
  }

  const action = data as Partial<NotesCreationPostAction>;
  return (
    action.action === "moveNote" &&
    typeof action.noteId === "string" &&
    typeof action.sourceSpaceId === "string"
  );
}

function isMoveNoteItemAction(data: unknown): data is Extract<
  NotesCreationPostAction,
  {
    action: "moveNoteItem";
  }
> {
  if (!(typeof data === "object" && data)) {
    return false;
  }

  const action = data as Partial<
    Extract<
      NotesCreationPostAction,
      {
        action: "moveNoteItem";
      }
    >
  >;
  return (
    action.action === "moveNoteItem" &&
    typeof action.noteId === "string" &&
    typeof action.noteItemId === "string" &&
    typeof action.sourceSpaceId === "string"
  );
}

function isMoveNoteItemsAction(data: unknown): data is Extract<
  NotesCreationPostAction,
  {
    action: "moveNoteItems";
  }
> {
  if (!(typeof data === "object" && data)) {
    return false;
  }

  const action = data as Partial<
    Extract<
      NotesCreationPostAction,
      {
        action: "moveNoteItems";
      }
    >
  >;
  return (
    action.action === "moveNoteItems" &&
    typeof action.noteId === "string" &&
    Array.isArray(action.noteItemIds) &&
    action.noteItemIds.length > 0 &&
    action.noteItemIds.every((noteItemId) => typeof noteItemId === "string") &&
    new Set(action.noteItemIds).size === action.noteItemIds.length &&
    typeof action.sourceSpaceId === "string"
  );
}

function isMoveNotesAction(data: unknown): data is Extract<
  NotesCreationPostAction,
  {
    action: "moveNotes";
  }
> {
  if (!(typeof data === "object" && data)) {
    return false;
  }

  const action = data as Partial<
    Extract<
      NotesCreationPostAction,
      {
        action: "moveNotes";
      }
    >
  >;
  return (
    action.action === "moveNotes" &&
    Array.isArray(action.noteIds) &&
    action.noteIds.length > 0 &&
    action.noteIds.every((noteId) => typeof noteId === "string") &&
    new Set(action.noteIds).size === action.noteIds.length &&
    typeof action.sourceSpaceId === "string"
  );
}

function isNotesCreationPostAction(
  data: unknown,
): data is NotesCreationPostAction {
  return (
    isMoveNoteAction(data) ||
    isMoveNotesAction(data) ||
    isMoveNoteItemAction(data) ||
    isMoveNoteItemsAction(data)
  );
}

const moveSubject = computed<"item" | "items" | "note" | "notes">(() => {
  if (isMoveNoteItemsAction(props.data)) {
    return "items";
  }
  if (isMoveNoteItemAction(props.data)) {
    return "item";
  }
  if (isMoveNotesAction(props.data)) {
    return "notes";
  }
  return "note";
});
const movingMessageKey = computed(() => `moving_${moveSubject.value}` as const);

function getMoveResultMessageKey(result: "failed" | "success") {
  return `move_${moveSubject.value}_${result}` as const;
}

async function runMoveAction(data: NotesCreationPostAction) {
  if (isMoveNoteItemsAction(data)) {
    return await noteItemsStore.moveMany(
      data.sourceSpaceId,
      data.noteId,
      {
        noteItemIds: data.noteItemIds,
        targetNoteId: null,
        targetSpaceId: props.spaceId,
      },
      {
        onError: "silent",
      },
    );
  }

  if (isMoveNoteItemAction(data)) {
    return await noteItemsStore.move(
      data.sourceSpaceId,
      data.noteId,
      data.noteItemId,
      {
        targetNoteId: null,
        targetSpaceId: props.spaceId,
      },
      {
        onError: "silent",
      },
    );
  }

  if (isMoveNotesAction(data)) {
    return await notesStore.moveMany(
      data.sourceSpaceId,
      data.noteIds,
      props.spaceId,
      {
        onError: "silent",
      },
    );
  }

  return await notesStore.move(data.sourceSpaceId, data.noteId, props.spaceId, {
    onError: "silent",
  });
}

onMounted(async () => {
  if (!isNotesCreationPostAction(props.data)) {
    emit("completed", false);
    return;
  }

  const result = await runMoveAction(props.data);

  if (result.ok) {
    toast.show({
      description: t(getMoveResultMessageKey("success")),
      type: "success",
    });
  } else if (!result.error.cancelled && result.error.code !== 401) {
    toast.show({
      description: t(getMoveResultMessageKey("failed")),
      type: "error",
    });
  }

  emit(
    "completed",
    !result.ok && (result.error.cancelled || result.error.code === 401),
  );
});
</script>
