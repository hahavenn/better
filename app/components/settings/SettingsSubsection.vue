<template>
  <section
    class="settings_subsection"
    :id="props.id"
  >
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
  id?: string;
  title: string;
}>();
</script>

<style scoped>
.settings_subsection {
  display: flex;
  flex-direction: column;
  gap: var(--s-6);
  scroll-margin-top: calc(
    var(--header-size) +
    var(--s-6) +
    var(--s-13) +
    var(--s-6)
  );

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--s-6);
  }

  @media (width >= 48rem) {
    scroll-margin-top: calc(
      var(--header-size) +
      var(--s-6) +
      var(--s-16) +
      var(--s-6)
    );
  }

  @media (width >= 80rem) {
    scroll-margin-top: calc(var(--header-size) + var(--s-6));
  }
}
</style>
