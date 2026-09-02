<template>
  <UiButton @click="logout">
    {{ $t('auth.log_out') }}
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
import logout from "~/utils/user/logout.js";
</script>

<style scoped></style>
