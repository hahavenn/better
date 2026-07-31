<template>
  <UiInput 
    v-model="username"
    @enter="passwordInputRef?.focus()"
    :label="$t('user.username')"
    :placeholder="$t('user.username')"
    :required="true"
  />
  <UiInput 
    v-model="password"
    @btnClick="isPasswordVisible = !isPasswordVisible"
    @enter="logInBtnRef?.focus()"
    ref="passwordInputRef"
    :label="$t('user.password._')"
    :placeholder="$t('user.password._')"
    :type="isPasswordVisible ? 'text' : 'password'"
    :button="{
      type: 'button',
      ariaLabel: isPasswordVisible ? $t('user.password.hide') : $t('user.password.show')
    }"
    :required="true"
  >
    <template #icon>
      <UiIcon :icon="isPasswordVisible ? 'visibility' : 'visibility_off'" />
    </template>
  </UiInput>
  <UiButton
    @click="logInHandler"
    ref="logInBtnRef"
    :palette="'neutral'"
    :type="'submit'"
    :ariaLabel="$t('auth.log_in')"
  >
    <span aria-hidden="true">{{ $t('auth.log_in') }}</span>
  </UiButton>
</template>

<script lang="ts" setup>
import { navigateTo, shallowRef, useLocaleRoute, useTemplateRef, useUserSession } from '#imports';
import { FetchError } from 'ofetch';

import type { UsersAuthLogInResponse } from '~~/shared/apiResponses/users/auth/logIn';
import { USER_ENDPOINTS } from '~~/shared/constants/users';

import PATHS from '~/constants/app/paths';

import UsersValidator from '~~/shared/validators/users/index.js';

import type { UserCredentials } from '~~/shared/types/users.js';

const localeRoute = useLocaleRoute()
const { fetch: fetchUserSession } = useUserSession()

const passwordInputRef = useTemplateRef("passwordInputRef")
const logInBtnRef = useTemplateRef("logInBtnRef")

const username = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef(false);

const errorMessage = defineModel<string | null>();

async function logInHandler() {
  const userCredentials: UserCredentials = {
    username: username.value,
    password: password.value
  }

  const userCredentialsParse = UsersValidator.credentials(userCredentials);
  if(userCredentialsParse.error) {
    /** @todo i18n */
    errorMessage.value = userCredentialsParse.error
    return
  }

  const user = await $fetch<UsersAuthLogInResponse>(
    USER_ENDPOINTS.AUTH.LOG_IN,
    {
      method: "POST",
      body: userCredentials
    }
  ).catch((error) => {
    /** @todo check after nuxt fix @todo i18n */
    errorMessage.value = error instanceof FetchError && error.statusText 
      ? error.statusText 
      : "Unknown error. Please contact developers for help"
    return null
  })

  if(!user) return

  await fetchUserSession()
  navigateTo(localeRoute({ path: PATHS.PROFILE }))
}
</script>

<style scoped></style>