import { defineStore } from "pinia";
import { shallowRef } from "vue";

/**
 * Selection shared by the single active selectable list on the page.
 *
 * @description The owning page resets this temporary state whenever its
 * active context changes or unmounts. Session cleanup provides an additional
 * boundary so entity ids cannot leak to another authenticated user
 */
const useSelectionStore = defineStore("selection", () => {
  const isActive = shallowRef(false);
  const selectedIds = shallowRef<string[]>([]);

  /**
   * Start a new selection session with an empty selection.
   */
  function activate() {
    selectedIds.value = [];
    isActive.value = true;
  }

  /**
   * Add an id to the selection without creating duplicates.
   *
   * @param id - Entity id to select
   */
  function select(id: string) {
    if (selectedIds.value.includes(id)) {
      return;
    }

    selectedIds.value = [
      ...selectedIds.value,
      id,
    ];
  }

  /**
   * Remove an id from the selection.
   *
   * @param id - Entity id to deselect
   */
  function deselect(id: string) {
    selectedIds.value = selectedIds.value.filter(
      (selectedId) => selectedId !== id,
    );
  }

  /**
   * Replace the selection with every unique id from the active list.
   *
   * @param ids - Entity ids to select
   */
  function selectAll(ids: readonly string[]) {
    selectedIds.value = [
      ...new Set(ids),
    ];
  }

  /**
   * Set or invert one entity's selection state.
   *
   * @param id - Entity id to update
   * @param selected - Explicit next state; omission inverts the current state
   */
  function toggle(id: string, selected?: boolean) {
    const shouldSelect = selected ?? !selectedIds.value.includes(id);

    if (shouldSelect) {
      select(id);
    } else {
      deselect(id);
    }
  }

  /**
   * Remove selected ids that are absent from the active list.
   *
   * @param validIds - Entity ids that still exist in the active list
   */
  function reconcile(validIds: readonly string[]) {
    const validIdSet = new Set(validIds);
    const reconciledIds = selectedIds.value.filter((id) => validIdSet.has(id));

    if (reconciledIds.length !== selectedIds.value.length) {
      selectedIds.value = reconciledIds;
    }
  }

  /**
   * End the selection session and clear every selected id.
   */
  function reset() {
    isActive.value = false;
    selectedIds.value = [];
  }

  return {
    isActive,
    selectedIds,
    activate,
    deselect,
    reconcile,
    reset,
    select,
    selectAll,
    toggle,
  };
});

export default useSelectionStore;
