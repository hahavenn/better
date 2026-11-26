<template>
  <UiInput
    autocomplete="username"
    ref="usernameInputRef"
    v-model="username"
    :error="usernameError"
    :label="$t('user.username')"
    :placeholder="$t('user.username')"
    :required="true"
    @enter="passwordInputRef?.focus"
  />
  <UiInput
    autocomplete="current-password"
    ref="passwordInputRef"
    v-model="password"
    :button="{
      ariaLabel: isPasswordVisible
        ? $t('user.password.hide')
        : $t('user.password.show'),
      ariaPressed: isPasswordVisible,
      type: 'button',
    }"
    :error="passwordError"
    :icon="{
      icon: isPasswordVisible ? 'visibility' : 'visibility_off',
    }"
    :label="$t('user.password._')"
    :placeholder="$t('user.password._')"
    :required="true"
    :submit-on-enter="true"
    :type="isPasswordVisible ? 'text' : 'password'"
    @btnClick="
      () => {
        isPasswordVisible = !isPasswordVisible;
      }
    "
  />
  <UiButton
    data-action-log="auth.login"
    :is-loading="isSubmitting"
    :type="'submit'"
  >
    {{ $t("auth.log_in") }}
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
import {
  nextTick,
  shallowRef,
  useI18n,
  useTemplateRef,
  useUserSession,
  watch,
} from "#imports";

import type { UsersAuthLogInResponse } from "~~/shared/apiResponses/users/auth/logIn";
import type { UserCredentials } from "~~/shared/types/users.js";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users";

import safeFetch from "~/utils/fetch/safeFetch.js";
import authErrorMessageKey from "~/utils/user/authErrorMessageKey.js";
import credentialsValidationMessageKey from "~/utils/user/credentialsValidationMessageKey.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import useAuthRedirect from "~/composables/useAuthRedirect.js";

const { t } = useI18n();
const { fetch: fetchUserSession } = useUserSession();
const { redirectAfterAuth } = useAuthRedirect();

const passwordInputRef = useTemplateRef("passwordInputRef");
const usernameInputRef = useTemplateRef("usernameInputRef");

const username = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef(false);
const usernameError = shallowRef<string | null>(null);
const passwordError = shallowRef<string | null>(null);

const errorMessage = defineModel<string | null>();

/**
 * Whether the log-in request is in flight
 *
 * @description
 * Puts the submit button into the loading state (loader, native `disabled`,
 * wait cursor) and blocks repeated submits until the request is finished.
 * The flag is not reset on success — it stays on through the redirect to the
 * return route, so the button reports the navigation too
 */
const isSubmitting = shallowRef(false);

watch(username, () => {
  usernameError.value = null;
  errorMessage.value = null;
});
watch(password, () => {
  passwordError.value = null;
  errorMessage.value = null;
});

async function logInHandler() {
  if (isSubmitting.value) {
    return;
  }

  const userCredentials: UserCredentials = {
    password: password.value,
    username: username.value,
  };

  errorMessage.value = null;
  usernameError.value = null;
  passwordError.value = null;

  const userCredentialsParse = UsersValidator.credentials(userCredentials);
  if (userCredentialsParse.error) {
    for (const issue of userCredentialsParse.error.issues) {
      const message = t(credentialsValidationMessageKey(issue), {
        maxLength:
          issue.field === "username"
            ? MAX_USERNAME_LENGTH
            : MAX_PASSWORD_LENGTH,
      });

      if (issue.field === "username") {
        usernameError.value ??= message;
      } else if (issue.field === "password") {
        passwordError.value ??= message;
      } else {
        errorMessage.value ??= message;
      }
    }

    await nextTick();
    if (usernameError.value) {
      usernameInputRef.value?.focus();
    } else if (passwordError.value) {
      passwordInputRef.value?.focus();
    }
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
    if (logInResult.error.cancelled) {
      return;
    }
    errorMessage.value = t(
      authErrorMessageKey("logIn", logInResult.error.code),
    );
    return;
  }

  await fetchUserSession();
  await redirectAfterAuth();
}

defineExpose({
  submit: logInHandler,
});
</script>

<style scoped></style>
