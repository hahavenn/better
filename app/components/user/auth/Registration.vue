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
    autocomplete="new-password"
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
    :type="isPasswordVisible ? 'text' : 'password'"
    @btnClick="
      () => {
        isPasswordVisible = !isPasswordVisible;
      }
    "
    @enter="confirmPasswordInputRef?.focus"
  />
  <UiInput
    autocomplete="new-password"
    ref="confirmPasswordInputRef"
    v-model="confirmPassword"
    :button="{
      ariaLabel: isConfirmPasswordVisible
        ? tLocal('password_hide_confirmed')
        : tLocal('password_show_confirmed'),
      ariaPressed: isConfirmPasswordVisible,
      type: 'button',
    }"
    :error="confirmPasswordError"
    :icon="{
      icon: isConfirmPasswordVisible ? 'visibility' : 'visibility_off',
    }"
    :label="tLocal('password_confirm')"
    :placeholder="tLocal('password_confirm')"
    :required="true"
    :submit-on-enter="true"
    :type="isConfirmPasswordVisible ? 'text' : 'password'"
    @btnClick="
      () => {
        isConfirmPasswordVisible = !isConfirmPasswordVisible;
      }
    "
  />
  <UiButton
    data-action-log="auth.registration"
    :is-loading="isSubmitting"
    :type="'submit'"
  >
    {{ tLocal("register") }}
  </UiButton>
</template>

<i18n
  lang="json"
  src="./Registration.locales.json"
></i18n>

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

import type { UsersAuthRegisterResponse } from "~~/shared/apiResponses/users/auth/register";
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

const { t: tGlobal } = useI18n({
  useScope: "global",
});
const { t: tLocal } = useI18n({
  useScope: "local",
});
const { fetch: fetchUserSession } = useUserSession();
const { redirectAfterAuth } = useAuthRedirect();

const passwordInputRef = useTemplateRef("passwordInputRef");
const confirmPasswordInputRef = useTemplateRef("confirmPasswordInputRef");
const usernameInputRef = useTemplateRef("usernameInputRef");

const username = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef(false);
const confirmPassword = shallowRef("");
const isConfirmPasswordVisible = shallowRef(false);
const usernameError = shallowRef<string | null>(null);
const passwordError = shallowRef<string | null>(null);
const confirmPasswordError = shallowRef<string | null>(null);

const errorMessage = defineModel<string | null>();

/**
 * Whether the registration request is in flight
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
  confirmPasswordError.value = null;
  errorMessage.value = null;
});
watch(confirmPassword, () => {
  confirmPasswordError.value = null;
  errorMessage.value = null;
});

async function registerHandler() {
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
  confirmPasswordError.value = null;

  const userCredentialsParse = UsersValidator.credentials(userCredentials);
  if (userCredentialsParse.error) {
    for (const issue of userCredentialsParse.error.issues) {
      const message = tGlobal(credentialsValidationMessageKey(issue), {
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
  }

  if (confirmPassword.value.length === 0) {
    confirmPasswordError.value = tGlobal(
      "auth.validation.password_confirmation.required",
    );
  } else if (confirmPassword.value !== password.value) {
    confirmPasswordError.value = tGlobal(
      "auth.validation.password_confirmation.mismatch",
    );
  }

  if (userCredentialsParse.error || confirmPasswordError.value !== null) {
    await nextTick();
    if (usernameError.value) {
      usernameInputRef.value?.focus();
    } else if (passwordError.value) {
      passwordInputRef.value?.focus();
    } else if (confirmPasswordError.value) {
      confirmPasswordInputRef.value?.focus();
    }
    return;
  }

  isSubmitting.value = true;

  const registerResult = await safeFetch<UsersAuthRegisterResponse>(
    USERS_ENDPOINTS.AUTH.REGISTER,
    {
      body: userCredentials,
      method: "POST",
    },
  );

  if (!registerResult.ok) {
    isSubmitting.value = false;
    if (registerResult.error.cancelled) {
      return;
    }
    errorMessage.value = tGlobal(
      authErrorMessageKey("register", registerResult.error.code),
    );
    return;
  }

  await fetchUserSession();
  await redirectAfterAuth();
}

defineExpose({
  submit: registerHandler,
});
</script>

<style scoped></style>
