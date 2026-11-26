<template>
  <UiDialog
    v-model="model"
    :has-description="true"
    :is-loading="isSubmitting"
    @cancel="onDialogCancel"
  >
    <template #default="{ descriptionId, titleId }">
      <h2 :id="titleId">{{ t("title") }}</h2>

      <p :id="descriptionId">
        {{ t("description") }}
      </p>

      <form
        :aria-describedby="formError ? formErrorId : undefined"
        @submit.prevent="confirm"
      >
        <UiInput
          autocomplete="current-password"
          ref="passwordInputRef"
          v-model="password"
          :button="{
            ariaLabel: isPasswordVisible
              ? $t('user.password.hide')
              : $t('user.password.show'),
            ariaPressed: isPasswordVisible,
            type: 'button',
          }"
          :disabled="isSubmitting"
          :error="passwordError"
          :icon="{
            icon: isPasswordVisible ? 'visibility' : 'visibility_off',
          }"
          :label="$t('user.password.current')"
          :label-visible="true"
          :placeholder="$t('user.password.current')"
          :required="true"
          :submit-on-enter="true"
          :type="isPasswordVisible ? 'text' : 'password'"
          @btnClick="isPasswordVisible = !isPasswordVisible"
        />

        <p
          class="form_error"
          role="alert"
          v-if="formError"
          :id="formErrorId"
        >
          {{ formError }}
        </p>

        <div class="actions">
          <UiButton
            :disabled="isSubmitting"
            @click="cancel"
          >
            {{ $t("action.cancel") }}
          </UiButton>

          <UiButton
            data-action-log="user.password.verify"
            :is-loading="isSubmitting"
            :palette="'forest'"
            :type="'submit'"
          >
            {{ $t("action.continue") }}
          </UiButton>
        </div>
      </form>
    </template>
  </UiDialog>
</template>

<i18n
  lang="json"
  src="./PasswordConfirmDialog.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  nextTick,
  shallowRef,
  useI18n,
  useId,
  useTemplateRef,
  watch,
} from "#imports";

import {
  MAX_PASSWORD_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import errorMessageKey from "~/utils/errors/errorMessageKey.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import useSafeFetch from "~/composables/useSafeFetch.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

const emit = defineEmits<{
  cancel: [];
  confirmed: [
    password: string,
  ];
}>();

const model = defineModel<boolean>({
  required: true,
});

const { t } = useI18n({
  useScope: "local",
});
const request = useSafeFetch();

const passwordInputRef =
  useTemplateRef<InstanceType<typeof UiInput>>("passwordInputRef");
const formErrorId = useId();

const password = shallowRef("");
const passwordError = shallowRef<string | null>(null);
const formError = shallowRef<string | null>(null);
const isPasswordVisible = shallowRef(false);
const isSubmitting = shallowRef(false);

watch(password, () => {
  passwordError.value = null;
  formError.value = null;
});

watch(model, (open) => {
  if (!open) {
    reset();
  }
});

function reset() {
  password.value = "";
  passwordError.value = null;
  formError.value = null;
  isPasswordVisible.value = false;
  isSubmitting.value = false;
}

function cancel() {
  model.value = false;
  emit("cancel");
}

function onDialogCancel() {
  reset();
  emit("cancel");
}

async function confirm() {
  if (isSubmitting.value) {
    return;
  }

  passwordError.value = null;
  formError.value = null;

  const validation = UsersValidator.verifyPassword({
    password: password.value,
  });
  if (!validation.success) {
    const issue = validation.error.issues[0];
    passwordError.value =
      issue?.code === "too_big"
        ? t("auth.validation.password.too_long", {
            maxLength: MAX_PASSWORD_LENGTH,
          })
        : t("auth.validation.password.required");
    await nextTick();
    passwordInputRef.value?.focus();
    return;
  }

  isSubmitting.value = true;
  const result = await request(
    USERS_ENDPOINTS.ME.VERIFY_PASSWORD,
    {
      body: validation.data,
      method: "POST",
    },
    {
      onError: "silent",
    },
  );

  if (!result.ok) {
    isSubmitting.value = false;
    if (result.error.cancelled) {
      return;
    }
    if (result.error.code === 403) {
      passwordError.value = t("user.errors.incorrect_current_password");
      await nextTick();
      passwordInputRef.value?.focus();
      return;
    }

    if (result.error.code !== 401) {
      formError.value = t(errorMessageKey(result.error.code));
    }
    return;
  }

  const confirmedPassword = password.value;
  emit("confirmed", confirmedPassword);
  model.value = false;
}
</script>

<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: var(--s-6);

  .form_error {
    color: var(--plt-red-text-default);
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--s-4);

    & > * {
      width: auto;
    }
  }
}
</style>
