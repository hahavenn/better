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
      >
        {{ errorMessage }}
      </span>
    </form>
  </div>
</template>

<script lang="ts" setup>
import AuthService from '~/services/auth';
import type { Sizes } from '~/types/sizes';

const formId = useId();
const elementsSize: Sizes = "--s-16";

const userLogin = shallowRef("");

const password = shallowRef("");
const isPasswordVisible = shallowRef<boolean>(false);

const errorMessage = shallowRef<string | null>(null);

async function loginHandler() {
  const response = await AuthService.login({
    login: userLogin.value,
    password: password.value
  });
  if(!response.ok) {
    errorMessage.value = response.error;
    return;
  }

  errorMessage.value = null;

  console.log("response", response)
}
</script>

<style scoped>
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
  color: var(--plt-red-text-dark-default);
}
</style>