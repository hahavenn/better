<template>
  <div class="options">
    <h2>{{ $t("workspaces.options_title") }}</h2>

    <UiCheckbox
      v-if="props.type === WORKSPACE_TYPES.NOTES"
      v-model="workspaceProgressBarModel"
      :label="$t('workspaces.progress_bar')"
    />
  </div>
</template>

<script
  lang="ts"
  setup
>
import { shallowRef } from "vue";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.ts";

const props = defineProps<{
  /**
   * Selected workspace type id, defines which additional options are shown
   */
  type: string;
}>();

const workspaceProgressBarModel = shallowRef(false);
</script>

<style scoped>
.options {
  display: flex;
  flex-direction: column;
  gap: var(--s-3);
}
</style>
