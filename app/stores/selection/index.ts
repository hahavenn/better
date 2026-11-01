import { defineStore } from "pinia";

import useSelection from "~/composables/useSelection.ts";

/**
 * Selection shared by the single active selectable list on the page.
 *
 * @description The owning page resets this temporary state whenever its
 * active context changes or unmounts. Session cleanup provides an additional
 * boundary so entity ids cannot leak to another authenticated user
 */
const useSelectionStore = defineStore("selection", () => useSelection());

export default useSelectionStore;
