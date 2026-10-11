<template>
  <UsernameForm />

  <UiDivider />

  <PasswordForm />
</template>

<script
  lang="ts"
  setup
>
import PasswordForm from "~/components/settings/account/PasswordForm.vue";
import UsernameForm from "~/components/settings/account/UsernameForm.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
</script>
