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
      <Note
        v-for="note in notes"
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

import useWorkspacesStore from "~/stores/workspaces/index.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.js";

import { notesRefreshKey } from "./provideInject.js";

import ProgressBar from "~/components/shared/ProgressBar/ProgressBar.vue";
import Note from "./Note.vue";

const { t } = useI18n({
  useScope: "local",
});

const workspacesStore = useWorkspacesStore();
const activeWorkspace = useActiveWorkspace();

const notesHeadingId = computed(() => `notes_${activeWorkspace.value?.id}`);

/**
 * Full workspace data (notes with their values), re-fetched via `refresh`
 */
const fullWorkspace = shallowRef<WorkspacesGetFullResponse | null>(null);

/**
 * Re-fetch the full workspace data (notes with their values)
 */
async function refresh() {
  const workspaceId = activeWorkspace.value?.id;
  if (!workspaceId) {
    fullWorkspace.value = null;
    return;
  }

  const result = await workspacesStore.getFull(workspaceId);

  fullWorkspace.value = result.ok ? result.data : null;
}

onMounted(refresh);
watch(
  () => activeWorkspace.value?.id,
  () => {
    refresh();
  },
);

provide(notesRefreshKey, refresh);

const notes = computed<NoteBaseWithValues[]>(() => {
  const full = fullWorkspace.value;
  return full?.type === WORKSPACE_TYPES.NOTES ? full.values : [];
});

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
    gap: var(--s-8);
    width: 100%;

    @media (width >= 48rem) {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    @media (width >= 80rem) {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }
}
</style>
