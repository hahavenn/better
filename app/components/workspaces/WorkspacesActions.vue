<template>
  <div class="actions_list">
    <UiButton
      aria-haspopup="menu"
      style="width: auto;"
      :aria="{ label: $t('workspaces.actions') }"
      :aria-expanded="false"
      :no-border="true"
    >
      {{ $t("workspaces.actions") }}
    </UiButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
import UiButton from "~/components/ui/Button/UiButton.vue";
</script>

<style scoped>
.actions_list {
  width: auto;

  padding: var(--s-2) var(--s-4);
}
</style>
