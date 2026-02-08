<template>
  <UiInput 
    v-model="userLogin"
    @enter="passwordInputRef?.focus()"
    :label="$t('user.login')"
    :placeholder="$t('user.login')"
    :required="true"
  />
  <UiInput 
    v-model="password"
    @btnClick="isPasswordVisible = !isPasswordVisible"
    @enter="confirmPasswordInputRef?.focus()"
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
  <UiInput 
    v-model="confirmPassword"
    @btnClick="isConfirmPasswordVisible = !isConfirmPasswordVisible"
    @enter="registerBtnRef?.focus()"
    ref="confirmPasswordInputRef"
    :label="$t('user.password.confirm')"
    :placeholder="$t('user.password.confirm')"
    :type="isConfirmPasswordVisible ? 'text' : 'password'"
    :button="{
      type: 'button',
      ariaLabel: isConfirmPasswordVisible ? $t('user.password.hide_confirmed') : $t('user.password.show_confirmed')
    }"
    :required="true"
  >
    <template #icon>
      <UiIcon :icon="isConfirmPasswordVisible ? 'visibility' : 'visibility_off'" />
    </template>
  </UiInput>
  <UiButton
    @click="registerHandler"
    ref="registerBtnRef"
    :palette="'neutral'"
    :type="'submit'"
    :ariaLabel="$t('auth.register')"
  >
    <span aria-hidden="true">{{ $t('auth.register') }}</span>
  </UiButton>
</template>

<script lang="ts" setup>
import type z from 'zod';
import { FetchError } from 'ofetch';
import { UserCredentialsZodSchema } from '~~/shared/zod/user';

import type { AuthLoginResponse as AuthRegisterResponse } from '~~/shared/types/api_response/auth/login';
import USER_ENDPOINTS from '~~/shared/constants/endpoints/user';

import PATHS from '~/constants/app/paths';

const localeRoute = useLocaleRoute()
const { fetch: fetchUserSession } = useUserSession()

const passwordInputRef = useTemplateRef("passwordInputRef")
const confirmPasswordInputRef = useTemplateRef("confirmPasswordInputRef")
const registerBtnRef = useTemplateRef("registerBtnRef")

const userLogin = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef(false);
const confirmPassword = shallowRef("");
const isConfirmPasswordVisible = shallowRef(false);

const errorMessage = defineModel<string | null>();

async function registerHandler() {
  const userCredentials: z.infer<typeof UserCredentialsZodSchema> = {
    login: userLogin.value,
    password: password.value
  }

  const userCredentialsParse = UserCredentialsZodSchema.safeParse(userCredentials);
  if(!userCredentialsParse.success) {
    /** @todo i18n */
    errorMessage.value = userCredentialsParse.error.issues[0]?.message ?? "Incorrect user credentials"
    return
  }

  const user = await $fetch<AuthRegisterResponse>(
    USER_ENDPOINTS.AUTH.REGISTER,
    {
      method: "POST",
      body: userCredentials
    }
  ).catch((error) => {
    /** @todo check after nuxt fix @todo i18n*/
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