<template>
  <div></div>
</template>

<script
  lang="ts"
  setup
>
import { navigateTo, useLocalePath } from "#imports";

import PATHS from "~/constants/app/paths";

const localePath = useLocalePath();

await navigateTo(localePath(PATHS.SETTINGS.ACCOUNT), {
  replace: true,
});
</script>

<style scoped></style>
