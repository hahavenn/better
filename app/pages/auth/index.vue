<template>
  <UiContainer :fullPageAvailable="true">
    <div>
      <form>
        <h1>Authorization</h1>
        <UiInput 
          v-model="login"
          :label="'Login'"
          :placeholder="'Login'"
        />
        <UiInput 
          v-model="password"
          @btnClick="isPasswordVisible = !isPasswordVisible"
          :label="'Password'"
          :placeholder="'Password'"
          :type="isPasswordVisible ? 'text' : 'password'"
          :buttonType="'button'"
        >
          <template #icon>
            <UiIcon :icon="isPasswordVisible ? 'visibility' : 'visibility_off'" />
          </template>
        </UiInput>
      </form>
    </div>
  </UiContainer>
</template>

<script lang="ts" setup>
const login = shallowRef("");
/** @todo check if passord input type exists */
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
