<template>
  <p
    aria-live="polite"
    class="a11y_visible"
  >
    {{ t(isMoveNoteValueAction(props.data) ? "moving_value" : "moving_note") }}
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

onMounted(async () => {
  if (!(isMoveNoteAction(props.data) || isMoveNoteValueAction(props.data))) {
    emit("completed", false);
    return;
  }

  const isValueMove = isMoveNoteValueAction(props.data);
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
      description: t(isValueMove ? "move_value_success" : "move_note_success"),
      type: "success",
    });
  } else if (result.error.code !== 401) {
    toast.show({
      description: t(isValueMove ? "move_value_failed" : "move_note_failed"),
      type: "error",
    });
  }

  emit("completed", !result.ok && result.error.code === 401);
});
</script>
