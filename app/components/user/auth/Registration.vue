<template>
  <UiInput 
    v-model="userLogin"
    :label="'Login'"
    :placeholder="'Login'"
    :required="true"
  />
  <UiInput 
    v-model="password"
    @btnClick="isPasswordVisible = !isPasswordVisible"
    :label="'Password'"
    :placeholder="'Password'"
    :type="isPasswordVisible ? 'text' : 'password'"
    :button="{
      type: 'button',
      ariaLabel: isPasswordVisible ? 'Hide password' : 'Show password'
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
    :label="'Confirm password'"
    :placeholder="'Confirm password'"
    :type="isConfirmPasswordVisible ? 'text' : 'password'"
    :button="{
      type: 'button',
      ariaLabel: isConfirmPasswordVisible ? 'Hide password' : 'Show password'
    }"
    :required="true"
  >
    <template #icon>
      <UiIcon :icon="isConfirmPasswordVisible ? 'visibility' : 'visibility_off'" />
    </template>
  </UiInput>
  <UiButton
    @click="registerHandler"
    :palette="'neutral'"
    :type="'submit'"
    :ariaLabel="'Log in'"
  >
    <span aria-hidden="true">Register</span>
  </UiButton>
</template>

<script lang="ts" setup>
import type z from 'zod';
import { FetchError } from 'ofetch';
import { UserCredentialsZodSchema } from '~~/shared/zod/user';

import type { AuthLoginResponse as AuthRegisterResponse } from '~~/shared/types/api_response/auth/login';
import USER_ENDPOINTS from '~~/shared/constants/endpoints/user';

import SITE_LINKS from '~/constants/links';

const { fetch: fetchUserSession } = useUserSession()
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
    /** @todo check after nuxt fix */
    errorMessage.value = error instanceof FetchError && error.statusText 
      ? error.statusText 
      : "Unknown error. Please contact developers for help"
    return null
  })

  if(!user) return

  await fetchUserSession()
  navigateTo(SITE_LINKS.PROFILE)
}
</script>

<style scoped></style>