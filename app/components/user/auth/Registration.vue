<template>
  <UiInput
    v-model="username"
    :label="$t('user.username')"
    :placeholder="$t('user.username')"
    :required="true"
    @enter="passwordInputRef?.focus"
  />
  <UiInput
    ref="passwordInputRef"
    v-model="password"
    :button="{
      ariaLabel: isPasswordVisible ? $t('user.password.hide') : $t('user.password.show'),
      type: 'button'
    }"
    :label="$t('user.password._')"
    :placeholder="$t('user.password._')"
    :required="true"
    :type="isPasswordVisible ? 'text' : 'password'"
    @btnClick="() => { isPasswordVisible = !isPasswordVisible }"
    @enter="confirmPasswordInputRef?.focus"
  >
    <template #icon>
      <UiIcon :icon="isPasswordVisible ? 'visibility' : 'visibility_off'" />
    </template>
  </UiInput>
  <UiInput
    ref="confirmPasswordInputRef"
    v-model="confirmPassword"
    :button="{
      ariaLabel: isConfirmPasswordVisible ? $t('user.password.hide_confirmed') : $t('user.password.show_confirmed'),
      type: 'button'
    }"
    :label="$t('user.password.confirm')"
    :placeholder="$t('user.password.confirm')"
    :required="true"
    :type="isConfirmPasswordVisible ? 'text' : 'password'"
    @btnClick="() => { isConfirmPasswordVisible = !isConfirmPasswordVisible }"
    @enter="registerBtnRef?.focus"
  >
    <template #icon>
      <UiIcon
        :icon="isConfirmPasswordVisible ? 'visibility' : 'visibility_off'"
      />
    </template>
  </UiInput>
  <UiButton
    ref="registerBtnRef"
    :aria="{ label: $t('auth.register') }"
    :palette="'neutral'"
    :type="'submit'"
    @click="registerHandler"
  >
    <span aria-hidden="true">{{ $t('auth.register') }}</span>
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
import { FetchError } from "ofetch";
import {
  navigateTo,
  shallowRef,
  useLocaleRoute,
  useTemplateRef,
  useUserSession,
} from "#imports";

import type { UsersAuthRegisterResponse } from "~~/shared/apiResponses/users/auth/register";
import type { UserCredentials } from "~~/shared/types/users.js";

import PATHS from "~/constants/app/paths";
import { USERS_ENDPOINTS } from "~~/shared/constants/users";

import UsersValidator from "~~/shared/validators/users/index.js";

const localeRoute = useLocaleRoute();
const { fetch: fetchUserSession } = useUserSession();

const passwordInputRef = useTemplateRef("passwordInputRef");
const confirmPasswordInputRef = useTemplateRef("confirmPasswordInputRef");
const registerBtnRef = useTemplateRef("registerBtnRef");

const username = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef(false);
const confirmPassword = shallowRef("");
const isConfirmPasswordVisible = shallowRef(false);

const errorMessage = defineModel<string | null>();

async function registerHandler() {
  const userCredentials: UserCredentials = {
    password: password.value,
    username: username.value,
  };

  const userCredentialsParse = UsersValidator.credentials(userCredentials);
  if (userCredentialsParse.error) {
    /** @todo i18n */
    errorMessage.value = userCredentialsParse.error;
    return;
  }

  // @todo error handle without catch? Maybe move to someCustomFetch?
  const user = await $fetch<UsersAuthRegisterResponse>(
    USERS_ENDPOINTS.AUTH.REGISTER,
    {
      body: userCredentials,
      method: "POST",
    },
  ).catch((error) => {
    /** @todo check after nuxt fix @todo i18n*/
    errorMessage.value =
      error instanceof FetchError && error.statusText
        ? error.statusText
        : "Unknown error. Please contact developers for help";
    return null;
  });

  if (!user) {
    return;
  }

  await fetchUserSession();
  navigateTo(
    localeRoute({
      path: PATHS.PROFILE,
    }),
  );
}
</script>

<style scoped></style>
