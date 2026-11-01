import { shallowRef } from "vue";

/**
 * Create an invocation-local selection controller.
 *
 * @description The caller owns the controller's lifetime and decides whether
 * to expose it through props, provide/inject or a Pinia store. Every invocation
 * is independent and no reactive state is shared at module scope.
 */
export default function () {
  const isActive = shallowRef(false);
  const selectedIds = shallowRef<string[]>([]);

  function activate() {
    selectedIds.value = [];
    isActive.value = true;
  }

  function select(id: string) {
    if (selectedIds.value.includes(id)) {
      return;
    }

    selectedIds.value = [
      ...selectedIds.value,
      id,
    ];
  }

  function deselect(id: string) {
    selectedIds.value = selectedIds.value.filter(
      (selectedId) => selectedId !== id,
    );
  }

  function selectAll(ids: readonly string[]) {
    selectedIds.value = [
      ...new Set(ids),
    ];
  }

  function toggle(id: string, selected?: boolean) {
    const shouldSelect = selected ?? !selectedIds.value.includes(id);

    if (shouldSelect) {
      select(id);
    } else {
      deselect(id);
    }
  }

  function reconcile(validIds: readonly string[]) {
    const validIdSet = new Set(validIds);
    const reconciledIds = selectedIds.value.filter((id) => validIdSet.has(id));

    if (reconciledIds.length !== selectedIds.value.length) {
      selectedIds.value = reconciledIds;
    }
  }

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
}
