<template>
  <section class="notes">
    <h2
      class="a11y_visible"
      :id="notesHeadingId"
    >
      {{ t("list_title") }}
    </h2>

    <ProgressBar
      v-if="isProgressBarVisible"
      :aria="{ labelledBy: notesHeadingId }"
      :completed="completedValuesCount"
      :total="completableValuesCount"
    />

    <ul :aria-labelledby="notesHeadingId">
      <NotePlaceholder
        v-if="isNoteAdding"
        @create="createNote"
      />

      <Note
        v-for="note in sortedNotes"
        :key="note.id"
        :note="note"
      />
    </ul>
  </section>
</template>

<i18n lang="json">
{
  "en": {
    "list_title": "Notes"
  },
  "ru": {
    "list_title": "Заметки"
  }
}
</i18n>

<script
  lang="ts"
  setup
>
import { computed, onMounted, provide, shallowRef, watch } from "vue";
import { useI18n } from "#imports";

import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js";
import type { NoteBaseWithValues } from "~~/shared/types/workspaces/values/notes/index.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import NotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";

import useWorkspacesStore from "~/stores/workspaces/index.ts";
import useNotesStore from "~/stores/workspaces/values/notes/index.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.js";

import { notesRefreshKey } from "./provideInject.js";
import useNotesContentState from "./state.js";

import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";
import Note from "./Note.vue";
import NotePlaceholder from "./NotePlaceholder.vue";

const { t } = useI18n({
  useScope: "local",
});

const workspacesStore = useWorkspacesStore();
const notesStore = useNotesStore();
const activeWorkspace = useActiveWorkspace();

const { isNoteAdding } = useNotesContentState();

const notesHeadingId = computed(() => `notes_${activeWorkspace.value?.id}`);

/**
 * Full workspace data (notes with their values), re-fetched via `refresh`
 */
const fullWorkspace = shallowRef<WorkspacesGetFullResponse | null>(null);

/**
 * Re-fetch the full workspace data (notes with their values) and normalize
 * the notes order
 */
async function refresh() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    fullWorkspace.value = null;
    return;
  }

  const result = await workspacesStore.getFull(workspaceId);

  fullWorkspace.value = result.ok ? result.data : null;

  await normalizeNotesOrder();
}

/**
 * Persist the sorted display order as `afterId` links
 *
 * @description
 * After a fetch the notes may carry a divergent `afterId` state (e.g. the
 * server returns several notes without `afterId`, or a just-created note
 * was inserted with `afterId: null` before the former first note). The
 * sorted order is linearized: every diverging note is patched to point to
 * its actual predecessor in that order
 */
async function normalizeNotesOrder() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  const updates = NotesHelper.getAfterIdUpdates(sortedNotes.value);

  for (const { noteId, afterId } of updates) {
    // biome-ignore lint/performance/noAwaitInLoops: updates are sequential by design — a chain is re-linked in order
    await notesStore.update(workspaceId, noteId, {
      afterId,
    });
  }
}

onMounted(refresh);
watch(
  () => activeWorkspace.value?.id,
  () => {
    // The "add note" mode belongs to the previous workspace — reset it
    isNoteAdding.value = false;
    refresh();
  },
);

provide(notesRefreshKey, refresh);

const notes = computed<NoteBaseWithValues[]>(() => {
  const full = fullWorkspace.value;
  return full?.type === WORKSPACE_TYPES.NOTES ? full.values : [];
});

/**
 * Notes in display order: without `afterId` first (in arrival order),
 * then the notes linked via `afterId` to their predecessors
 */
const sortedNotes = computed<NoteBaseWithValues[]>(() =>
  NotesHelper.sortByAfterId(notes.value),
);

const completableValuesCount = computed(() =>
  notes.value.reduce(
    (acc, note) => acc + (note.canBeComplete ? note.values.length : 0),
    0,
  ),
);
const completedValuesCount = computed(() =>
  notes.value.reduce(
    (acc, note) =>
      acc +
      (note.canBeComplete ? note.values.filter((v) => v.complete).length : 0),
    0,
  ),
);

/**
 * Progress bar visibility comes from the full workspace settings (the list
 * response carries no type-specific settings)
 */
const isProgressBarVisible = computed(() => {
  const full = fullWorkspace.value;
  return (
    full?.type === WORKSPACE_TYPES.NOTES && full.settings.progressBar === true
  );
});

/**
 * Create a new note and refresh the full workspace
 *
 * @description
 * The note is created with `afterId: null` (a new list head). The server
 * returns notes in insertion order, so the former first note would arrive
 * before the created one and head notes are sorted by arrival order — the
 * two would swap places. To keep the created note first, the former first
 * note is re-linked to it (`afterId` = the created note's id) right away,
 * before the refresh; the refresh then only normalizes any remaining
 * divergences
 *
 * @param name - name of the note to create
 */
async function createNote(name: string) {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    return;
  }

  const result = await notesStore.create(workspaceId, [
    {
      id: null,
      name,
      canBeComplete: false,
      workspaceId,
      afterId: null,
      // Timestamps are generated by the server (null = nothing to put in
      // them) — this is the online path
      createdAt: null,
      updatedAt: null,
      values: [],
    },
  ]);

  if (!result.ok) {
    return;
  }

  const [createdNote] = result.data.success;
  const formerFirstNote = sortedNotes.value[0];

  if (createdNote && formerFirstNote) {
    await notesStore.update(workspaceId, formerFirstNote.id, {
      afterId: createdNote.id,
    });
  }

  isNoteAdding.value = false;
  await refresh();
}
</script>

<style scoped>
.notes {
  display: flex;
  flex-direction: column;
  gap: var(--s-8);

  ul {
    display: grid;
    grid-template-columns: repeat(1, minmax(0, 1fr));
    grid-auto-flow: row dense;
    gap: var(--s-5);
    width: 100%;

    @media (width >= 48rem) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
    @media (width >= 80rem) {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
  }
}
</style>
