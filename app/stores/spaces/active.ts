import { defineStore } from "pinia";
import { shallowRef } from "vue";

import type { SpaceBase } from "~~/shared/types/spaces/core";

/**
 * Active space id state.
 *
 * @description
 * Holds only the id. The space object itself is resolved from the
 * spaces store via `useActiveSpace()` composable to avoid
 * a circular import between the stores
 */
const useActiveSpaceStore = defineStore("activeSpace", () => {
  const activeId = shallowRef<SpaceBase["id"] | null>(null);

  function setActive(id: SpaceBase["id"] | null) {
    activeId.value = id;
  }

  function reset() {
    activeId.value = null;
  }

  return {
    activeId,
    setActive,
    reset,
  };
});
export default useActiveSpaceStore;
