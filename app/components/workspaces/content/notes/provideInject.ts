import type { InjectionKey } from "vue";

/**
 * Function to re-fetch the full workspace data (notes with their values)
 */
export const notesRefreshKey = Symbol("notesRefreshKey") as InjectionKey<
  () => Promise<void>
>;
