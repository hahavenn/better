<template>
  <AppHeader />

  <main>
    <NuxtPage />
  </main>
</template>

<script setup lang="ts">
import AppHeader from "./components/app/Header/AppHeader.vue";
</script>

<style scoped>
main {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: var(--s-6);

  width: 100%;
  @media (width >= 80rem) {
    max-width: var(--s-15);
  }
}
</style>

<style>
body {
  background-color: var(--color-neutral-200);
  @media (prefers-color-scheme: dark) {
    background-color: var(--color-neutral-950);
  }
}

#__better {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: var(--s-6);

  padding: 
    var(--s-0)
    var(--s-6)
    var(--s-6)
    var(--s-6)
  ;
}
</style>