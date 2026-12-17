<template>
  <UiSubsections>
    <template
      v-for="(subsection, index) in ACCOUNT_SETTINGS_SUBSECTIONS"
      :key="subsection.key"
    >
      <component :is="subsection.component" />

      <UiDivider v-if="index < ACCOUNT_SETTINGS_SUBSECTIONS.length - 1" />
    </template>
  </UiSubsections>
</template>

<script
  lang="ts"
  setup
>
import type { Component } from "vue";

import SETTINGS_SECTIONS from "~/constants/settings/sections";

import DeleteAccount from "~/components/settings/account/DeleteAccount.vue";
import PasswordForm from "~/components/settings/account/PasswordForm.vue";
import UsernameForm from "~/components/settings/account/UsernameForm.vue";
import UiDivider from "~/components/ui/Divider/UiDivider.vue";
import UiSubsections from "~/components/ui/SidebarLayout/UiSubsections.vue";

type AccountSubsectionKey = keyof typeof SETTINGS_SECTIONS.account.subsections;

const ACCOUNT_SUBSECTION_COMPONENTS = {
  delete: DeleteAccount,
  password: PasswordForm,
  username: UsernameForm,
} as const satisfies Record<AccountSubsectionKey, Component>;

const ACCOUNT_SETTINGS_SUBSECTIONS = (
  Object.keys(SETTINGS_SECTIONS.account.subsections) as AccountSubsectionKey[]
).map((key) => ({
  component: ACCOUNT_SUBSECTION_COMPONENTS[key],
  key,
}));
</script>
