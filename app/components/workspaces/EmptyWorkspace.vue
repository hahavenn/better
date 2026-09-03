<template>
  <div class="empty">
    <p role="status">{{ $t('workspaces.empty_create_info') }}</p>

    <UiButton @click="() => { emit('create') }">
      {{ $t("action.create") }}
    </UiButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
const emit = defineEmits<{
  create: [];
}>();
</script>

<style scoped>
.empty {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: var(--s-7);

  align-items: center;
  align-self: center;
  justify-content: center;

  max-width: 320px;

  p {
    text-align: center;
  }
}
</style>
