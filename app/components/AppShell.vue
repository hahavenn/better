<template>
  <AppHeader />

  <main>
    <slot></slot>
  </main>

  <UiToastHost />
</template>

<script
  lang="ts"
  setup
>
import { computed } from "vue";
import { useColorMode, useHead } from "#imports";

import AppHeader from "~/components/AppHeader.vue";
import UiToastHost from "~/components/ui/Toast/UiToastHost.vue";

const props = defineProps<{
  title: string;
}>();

const colorMode = useColorMode();

useHead({
  link: [
    {
      href: computed(() =>
        colorMode.value === "light"
          ? "/favicon_light.ico"
          : "/favicon_dark.ico",
      ),
      rel: "icon",
    },
  ],
  meta: [
    {
      content: "width=device-width, initial-scale=1",
      name: "viewport",
    },
    {
      charset: "utf-8",
    },
  ],
  title: computed(() => props.title),
});
</script>

<style scoped>
main {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  width: 100%;

  margin-top: calc(var(--header-size) + var(--s-6));
}
</style>
