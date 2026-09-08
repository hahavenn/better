<template>
  <div>{{ activeWorkspace?.id }}</div>
</template>

<script
  lang="ts"
  setup
>
import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

const activeWorkspace = useActiveWorkspace();
</script>

<style scoped></style>
