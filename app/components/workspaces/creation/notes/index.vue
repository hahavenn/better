<template>
  <p
    aria-live="polite"
    class="a11y_visible"
  >
    {{
      t(
        isMoveNoteValueAction(props.data)
          ? "moving_value"
          : isMoveNotesAction(props.data)
            ? "moving_notes"
            : "moving_note",
      )
    }}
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
import { onMounted } from "vue";
import { useI18n } from "#imports";

import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";
import type { NotesCreationPostAction } from "./types.js";

import useNotesStore from "~/stores/workspaces/values/notes/index.js";
import useNotesValuesStore from "~/stores/workspaces/values/notes/values/notesValues.js";

import useToast from "~/composables/useToast.js";

const props = defineProps<{
  data: unknown;
  workspaceId: WorkspaceBase["id"];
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
const notesValuesStore = useNotesValuesStore();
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
    typeof action.sourceWorkspaceId === "string"
  );
}

function isMoveNoteValueAction(data: unknown): data is Extract<
  NotesCreationPostAction,
  {
    action: "moveNoteValue";
  }
> {
  if (!(typeof data === "object" && data)) {
    return false;
  }

  const action = data as Partial<
    Extract<
      NotesCreationPostAction,
      {
        action: "moveNoteValue";
      }
    >
  >;
  return (
    action.action === "moveNoteValue" &&
    typeof action.noteId === "string" &&
    typeof action.noteValueId === "string" &&
    typeof action.sourceWorkspaceId === "string"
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
    typeof action.sourceWorkspaceId === "string"
  );
}

onMounted(async () => {
  if (
    !(
      isMoveNoteAction(props.data) ||
      isMoveNotesAction(props.data) ||
      isMoveNoteValueAction(props.data)
    )
  ) {
    emit("completed", false);
    return;
  }

  const isValueMove = isMoveNoteValueAction(props.data);
  const isNotesMove = isMoveNotesAction(props.data);
  const result = isValueMove
    ? await notesValuesStore.move(
        props.data.sourceWorkspaceId,
        props.data.noteId,
        props.data.noteValueId,
        {
          targetNoteId: null,
          targetWorkspaceId: props.workspaceId,
        },
        {
          onError: "silent",
        },
      )
    : isNotesMove
      ? await notesStore.moveMany(
          props.data.sourceWorkspaceId,
          props.data.noteIds,
          props.workspaceId,
          {
            onError: "silent",
          },
        )
      : await notesStore.move(
          props.data.sourceWorkspaceId,
          props.data.noteId,
          props.workspaceId,
          {
            onError: "silent",
          },
        );

  if (result.ok) {
    toast.show({
      description: t(
        isValueMove
          ? "move_value_success"
          : isNotesMove
            ? "move_notes_success"
            : "move_note_success",
      ),
      type: "success",
    });
  } else if (result.error.code !== 401) {
    toast.show({
      description: t(
        isValueMove
          ? "move_value_failed"
          : isNotesMove
            ? "move_notes_failed"
            : "move_note_failed",
      ),
      type: "error",
    });
  }

  emit("completed", !result.ok && result.error.code === 401);
});
</script>
