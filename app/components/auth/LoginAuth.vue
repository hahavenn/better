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
      >
        <span>Log in</span>
      </UiButton>
      <span
        v-show="errorMessage"
        class="error"
        role="alert"
      >
        {{ errorMessage }}
      </span>
    </form>
  </div>
</template>

<script lang="ts" setup>
import type z from 'zod';
import { UserCredentialsZodSchema } from '~~/shared/zod/user';

import type { Sizes } from '~/types/sizes';

import type { AuthLoginResponse } from '~~/shared/types/api_response/auth/login';
import type { ErrorResponse } from '~~/shared/types/api_response/error';
import AUTH_ENDPOINTS from '~~/shared/constants/endpoints/auth';

import useUserStore from '~/stores/user';

const userStore = useUserStore();

const formId = useId();
const elementsSize: Sizes = "--s-16";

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

  let response: AuthLoginResponse | ErrorResponse
  try {
    response = await $fetch<AuthLoginResponse | ErrorResponse>(
      AUTH_ENDPOINTS.LOGIN,
      {
        method: "POST",
        body: userCredentials
      }
    );
    if("message" in response) throw response.message
  } catch (error) {
    errorMessage.value = typeof error === "string" ? error : "Unknown error. Please contact developers for help"
  }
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