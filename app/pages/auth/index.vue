<template>
  <UiContainer :fullPageAvailable="true">
    <div>
      <form @submit.prevent="console.log('submit!')" :aria-labelledby="formId">
        <h1 :id="formId">Authorization</h1>
        <UiInput 
          v-model="login"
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
          :palette="'neutral'"
          :type="'submit'"
          :size="elementsSize"
        >
          <span class="text_default">Log in</span>
        </UiButton>
      </form>
    </div>
  </UiContainer>
</template>

<script lang="ts" setup>
import type { Sizes } from '~/types/sizes';

const formId = useId();
const elementsSize: Sizes = "--s-16";

const login = shallowRef("");

const password = shallowRef("");
const isPasswordVisible = shallowRef<boolean>(false);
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
</style>
