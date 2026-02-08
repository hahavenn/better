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
    @click="loginHandler"
    ref="logInBtnRef"
    :palette="'neutral'"
    :type="'submit'"
    :ariaLabel="$t('auth.log_in')"
  >
    <span aria-hidden="true">{{ $t('auth.log_in') }}</span>
  </UiButton>
</template>

<script lang="ts" setup>
import type z from 'zod';
import { FetchError } from 'ofetch';
import { UserCredentialsZodSchema } from '~~/shared/zod/user';

import type { AuthLoginResponse } from '~~/shared/types/api_response/auth/login';
import USER_ENDPOINTS from '~~/shared/constants/endpoints/user';

import PATHS from '~/constants/app/paths';

const localeRoute = useLocaleRoute()
const { fetch: fetchUserSession } = useUserSession()

const passwordInputRef = useTemplateRef("passwordInputRef")
const logInBtnRef = useTemplateRef("logInBtnRef")

const userLogin = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef(false);

const errorMessage = defineModel<string | null>();

async function loginHandler() {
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

  const user = await $fetch<AuthLoginResponse>(
    USER_ENDPOINTS.AUTH.LOGIN,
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