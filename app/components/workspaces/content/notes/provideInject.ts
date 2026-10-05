import type { InjectionKey } from "vue";

import type useNotesDragAndDrop from "~/composables/useNotesDragAndDrop.js";

/**
 * Function to re-fetch the full workspace data (notes with their values)
 */
export const notesRefreshKey = Symbol("notesRefreshKey") as InjectionKey<
  () => Promise<void>
>;

/**
 * Notes drag & drop context (state and handlers) from `useNotesDragAndDrop`
 */
export const notesDragAndDropKey = Symbol(
  "notesDragAndDropKey",
) as InjectionKey<ReturnType<typeof useNotesDragAndDrop>>;
