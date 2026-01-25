<template>
  <div>
    <form @submit.prevent="" :aria-labelledby="formId">
      <h1 :id="formId">Authorization</h1>
      <UiInput 
        v-model="userLogin"
        :label="'Login'"
        :placeholder="'Login'"
        :required="true"
        :size="elementsSize"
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
        :size="elementsSize"
      >
        <template #icon>
          <UiIcon :icon="isPasswordVisible ? 'visibility' : 'visibility_off'" />
        </template>
      </UiInput>
      <UiButton
        @click="loginHandler"
        :palette="'neutral'"
        :type="'submit'"
        :size="elementsSize"
        :ariaLabel="'Log in'"
      >
        <span aria-hidden="true">Log in</span>
      </UiButton>
      <span
        v-show="errorMessage"
        class="error"
        role="alert"
      >
        {{ errorMessage }}
      </span>

      <UiSwitcherSlash 
        v-model="currAuthOption"
        :options="authOptions"
        :title="'Authenticate action options'"
      />
    </form>
  </div>
</template>

<script lang="ts" setup>
import type z from 'zod';
import { FetchError } from 'ofetch';
import { UserCredentialsZodSchema } from '~~/shared/zod/user';

import type { Sizes } from '~/types/sizes';
import type { SwitcherOption } from '~/components/ui/Switcher/Slash/types';

import type { AuthLoginResponse } from '~~/shared/types/api_response/auth/login';
import USER_ENDPOINTS from '~~/shared/constants/endpoints/user';

import SITE_LINKS from '~/constants/links';
import logout from '~/utils/user/logout';

const { user } = useUserSession()

const AUTH_OPTIONS = {
  login: { name: "Login" },
  register: { name: "Register" },
  logout: { name: "Logout" }
}
const authOptions = computed<SwitcherOption[]>(() => {
  const options = [
    AUTH_OPTIONS.login,
    AUTH_OPTIONS.register
  ]

  if(user.value) options.push(AUTH_OPTIONS.logout)

  return options
})
const currAuthOption = shallowRef<SwitcherOption>({ name: "Login" })
watch(currAuthOption, async (o) => {
  if(o.name === AUTH_OPTIONS.logout.name) logout()
})

const formId = "Authorization";
const elementsSize: Sizes = "--s-16";

const { fetch: fetchUserSession } = useUserSession()
const userLogin = shallowRef("");
const password = shallowRef("");
const isPasswordVisible = shallowRef<boolean>(false);

const errorMessage = shallowRef<string | null>(null);

async function loginHandler() {
  const userCredentials: z.infer<typeof UserCredentialsZodSchema> = {
    login: userLogin.value,
    password: password.value
  }

  const userCredentialsParse = UserCredentialsZodSchema.safeParse(userCredentials);
  if(!userCredentialsParse.success) {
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

<style scoped>
/* @todo maybe remove? */
div {
  display: grid;
  place-items: center;

  height: 100%;
  width: 100%;
}

form {
  width: 18rem;

  display: flex;
  align-items: center;
  flex-direction: column;
  gap: var(--s-5);
}

.error {
  color: var(--plt-red-text-default);
}
</style>