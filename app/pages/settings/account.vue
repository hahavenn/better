<template>
  <UsernameForm />
  <UiDivider />
  <PasswordForm />
  <UiDivider />
  <DeleteAccount />
</template>

<script
  lang="ts"
  setup
>
import DeleteAccount from "~/components/settings/account/DeleteAccount.vue";
import PasswordForm from "~/components/settings/account/PasswordForm.vue";
import UsernameForm from "~/components/settings/account/UsernameForm.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
</script>
