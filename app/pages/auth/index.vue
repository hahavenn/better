<template>
  <UiContainer>
    <div class="wrp">
      <form @submit.prevent="" :aria-labelledby="formName">
        <h1 :id="formName">{{ formName }}</h1>
        <component 
          :is="currFormComponent" 
          v-model="formError"
        />

        <span
          v-show="formError"
          class="error"
          role="alert"
        >
          {{ formError }}
        </span>
      </form>

      <UiSwitcherSlash 
        v-model="currAuthOption"
        :options="authOptions"
        :title="$t('auth.action_options')"
      />
    </div>
  </UiContainer>
</template>

<script lang="ts" setup>
import logout from '~/utils/user/logout';

import type { SwitcherOption } from '~/components/ui/Switcher/Slash/types';
import type { Sizes } from '~/types/elements/sizes';

import { UiButtonSizeKey } from '~/components/ui/Button/provideInject';
import { UiInputSizeKey } from '~/components/ui/Input/provideInject';

import Authorization from '~/components/user/auth/Authorization.vue';
import Registration from '~/components/user/auth/Registration.vue';

const { t } = useI18n()
const { user } = useUserSession()

const AUTH_OPTIONS = {
  login: { value: "authorization", name: t("auth.authorization") },
  register: { value: "registration", name: t("auth.registration") },
  logout: { value: "logout", name: t("auth.log_out") }
}
const authOptions = computed<SwitcherOption[]>(() => {
  const options = [
    AUTH_OPTIONS.login,
    AUTH_OPTIONS.register
  ]

  if(user.value) options.push(AUTH_OPTIONS.logout)

  return options
})
const currAuthOption = shallowRef<SwitcherOption>(AUTH_OPTIONS.login)
watch(currAuthOption, (newOption, oldOption) => {
  if(newOption !== oldOption) {
    formError.value = null
  }

  if(newOption.name === AUTH_OPTIONS.logout.name) logout()
})

const elementsSize: Sizes = "--s-16"
provide(UiButtonSizeKey, elementsSize)
provide(UiInputSizeKey, elementsSize)
const currFormComponent = computed(() => 
  currAuthOption.value.name === AUTH_OPTIONS.register.name 
    ? Registration 
    : Authorization
)
const formName = computed(() => 
  currAuthOption.value.name === AUTH_OPTIONS.register.name 
    ? t("auth.registration")
    : t("auth.authorization")
)
const formError = shallowRef<string | null>(null)
</script>

<style scoped>
.wrp {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;

  gap: var(--s-8);

  flex: 1;
}

form {
  width: 18rem;

  display: flex;
  place-items: center;
  flex-direction: column;
  gap: var(--s-5);

  .error {
    color: var(--plt-red-text-default);
  }
}
</style>
