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
    @enter="logInBtnRef?.focus"
  >
    <template #icon>
      <UiIcon :icon="isPasswordVisible ? 'visibility' : 'visibility_off'" />
    </template>
  </UiInput>
  <UiButton
    ref="logInBtnRef"
    :aria="{ label: $t('auth.log_in') }"
    :palette="'neutral'"
    :type="'submit'"
    @click="logInHandler"
  >
    <span aria-hidden="true">{{ $t('auth.log_in') }}</span>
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

import type { UsersAuthLogInResponse } from "~~/shared/apiResponses/users/auth/logIn";
import type { UserCredentials } from "~~/shared/types/users.js";

import PATHS from "~/constants/app/paths";
import { USERS_ENDPOINTS } from "~~/shared/constants/users";

import UsersValidator from "~~/shared/validators/users/index.js";

const localeRoute = useLocaleRoute();
const { fetch: fetchUserSession } = useUserSession();

const passwordInputRef = useTemplateRef("passwordInputRef");
const logInBtnRef = useTemplateRef("logInBtnRef");

const username = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef(false);

const errorMessage = defineModel<string | null>();

async function logInHandler() {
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
  const user = await $fetch<UsersAuthLogInResponse>(
    USERS_ENDPOINTS.AUTH.LOG_IN,
    {
      body: userCredentials,
      method: "POST",
    },
  ).catch((error) => {
    /** @todo check after nuxt fix @todo i18n */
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
