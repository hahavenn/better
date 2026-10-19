<template>
  <div class="actions_list">
    <UiLinkButton
      data-action-log="workspace.create.open"
      style="width: auto;"
      :aria-label="$t('workspaces.actions.create')"
      :icon="{ icon: 'add' }"
      :to="$localePath(PATHS.CREATE)"
    >
      {{ $t("action.create") }}
    </UiLinkButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
import PATHS from "~/constants/app/paths.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
</script>

<style scoped>
.actions_list {
  width: auto;

  padding: var(--s-2) var(--s-4);

  display: flex;
  flex-direction: row;
  align-items: center;
  gap: var(--s-4);
}
</style>
