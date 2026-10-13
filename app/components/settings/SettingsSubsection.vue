<template>
  <section class="settings_subsection">
    <h2>{{ props.title }}</h2>

    <div class="content">
      <slot />
    </div>
  </section>
</template>

<script
  lang="ts"
  setup
>
const props = defineProps<{
  title: string;
}>();
</script>

<style scoped>
.settings_subsection {
  display: flex;
  flex-direction: column;
  gap: var(--s-6);

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--s-6);
  }
}
</style>
