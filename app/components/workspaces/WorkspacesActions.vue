<template>
  <div class="actions_list">
    <UiButton
      style="width: auto; "
      :aria-expanded="false"
      :aria-label="$t('workspaces.actions.create')"
      @click="emit('create')"
    >
      <UiIcon :icon="'add'" />

      {{ $t("action.create") }}
    </UiButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
import UiButton from "~/components/ui/Button/UiButton.vue";

const emit = defineEmits<{
  create: [];
}>();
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
