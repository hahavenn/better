<template>
  <div class="ui_subsections">
    <slot />
  </div>
</template>

<style scoped>
.ui_subsections {
  display: flex;
  flex-direction: column;
  gap: var(--s-11);
  min-width: 0;

  @media (width >= 80rem) {
    gap: var(--s-12);
  }
}
</style>
