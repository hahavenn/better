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
    :aria-label="$t('auth.log_in')"
    :is-loading="isSubmitting"
    :palette="'neutral'"
    :type="'submit'"
    @click="logInHandler"
  >
    <span aria-hidden="true">{{ $t("auth.log_in") }}</span>
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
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

import safeFetch from "~/utils/fetch/safeFetch.js";

import UsersValidator from "~~/shared/validators/users/index.js";

const localeRoute = useLocaleRoute();
const { fetch: fetchUserSession } = useUserSession();

const passwordInputRef = useTemplateRef("passwordInputRef");
const logInBtnRef = useTemplateRef("logInBtnRef");

const username = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef(false);

const errorMessage = defineModel<string | null>();

/**
 * Whether the log-in request is in flight
 *
 * @description
 * Puts the submit button into the loading state (loader, native `disabled`,
 * wait cursor) and blocks repeated submits until the request is finished.
 * The flag is not reset on success — it stays on through the redirect to the
 * home page, so the button reports the navigation too
 */
const isSubmitting = shallowRef(false);

async function logInHandler() {
  if (isSubmitting.value) {
    return;
  }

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

  isSubmitting.value = true;

  const logInResult = await safeFetch<UsersAuthLogInResponse>(
    USERS_ENDPOINTS.AUTH.LOG_IN,
    {
      body: userCredentials,
      method: "POST",
    },
  );

  if (!logInResult.ok) {
    isSubmitting.value = false;
    errorMessage.value = logInResult.error.message ?? $t("errors.unknown");
    return;
  }

  await fetchUserSession();
  navigateTo(
    localeRoute({
      path: PATHS.HOME,
    }),
  );
}
</script>

<style scoped></style>
