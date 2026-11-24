<template>
  <UiDialog
    v-model="model"
    :has-description="true"
    :is-loading="props.isLoading"
    @cancel="onDialogCancel"
  >
    <template #default="{ descriptionId, titleId }">
      <h2 :id="titleId">
        {{ t("title") }}
      </h2>

      <p :id="descriptionId">
        {{ t("description") }}
      </p>

      <form
        :aria-describedby="displayedFormError ? formErrorId : undefined"
        @submit.prevent="confirm"
      >
        <UiInput
          autocomplete="off"
          ref="usernameInputRef"
          v-model="username"
          :disabled="props.isLoading"
          :error="usernameError"
          :label="$t('user.username')"
          :label-visible="true"
          :placeholder="$t('user.username')"
          :required="true"
          @enter="passwordInputRef?.focus"
        />

        <UiInput
          autocomplete="off"
          ref="passwordInputRef"
          v-model="password"
          :button="{
            ariaLabel: isPasswordVisible
              ? $t('user.password.hide')
              : $t('user.password.show'),
            ariaPressed: isPasswordVisible,
            type: 'button',
          }"
          :disabled="props.isLoading"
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
          v-if="displayedFormError"
          :id="formErrorId"
        >
          {{ displayedFormError }}
        </p>

        <div class="actions">
          <UiButton
            :disabled="props.isLoading"
            @click="cancel"
          >
            {{ $t("action.cancel") }}
          </UiButton>

          <UiButton
            data-action-log="user.account.delete"
            :is-loading="props.isLoading"
            :palette="'red'"
            :type="'submit'"
            :use-thematic-palette="false"
          >
            {{ $t("action.delete") }}
          </UiButton>
        </div>
      </form>
    </template>
  </UiDialog>
</template>

<i18n
  lang="json"
  src="./LoginPasswordConfirmDialog.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  shallowRef,
  useI18n,
  useId,
  useTemplateRef,
  watch,
} from "#imports";

import type { UserCredentials } from "~~/shared/types/users.js";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
} from "~~/shared/constants/users.js";

import credentialsValidationMessageKey from "~/utils/user/credentialsValidationMessageKey.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

const props = withDefaults(
  defineProps<{
    error?: string | null;
    isLoading?: boolean;
  }>(),
  {
    error: null,
    isLoading: false,
  },
);

const emit = defineEmits<{
  cancel: [];
  change: [];
  confirmed: [
    credentials: UserCredentials,
  ];
}>();

const model = defineModel<boolean>({
  required: true,
});

const { t } = useI18n({
  useScope: "local",
});

const usernameInputRef =
  useTemplateRef<InstanceType<typeof UiInput>>("usernameInputRef");
const passwordInputRef =
  useTemplateRef<InstanceType<typeof UiInput>>("passwordInputRef");
const formErrorId = useId();

const username = shallowRef("");
const password = shallowRef("");
const usernameError = shallowRef<string | null>(null);
const passwordError = shallowRef<string | null>(null);
const isPasswordVisible = shallowRef(false);

const displayedFormError = computed(
  () => usernameError.value ?? passwordError.value ?? props.error,
);

watch(username, clearErrors);
watch(password, clearErrors);
watch(
  () => props.error,
  async (error) => {
    if (!error) {
      return;
    }

    await nextTick();
    passwordInputRef.value?.focus();
  },
);
watch(model, (open) => {
  if (!open) {
    reset();
  }
});

function clearErrors() {
  usernameError.value = null;
  passwordError.value = null;
  emit("change");
}

function reset() {
  username.value = "";
  password.value = "";
  usernameError.value = null;
  passwordError.value = null;
  isPasswordVisible.value = false;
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
  if (props.isLoading) {
    return;
  }

  usernameError.value = null;
  passwordError.value = null;

  const validation = UsersValidator.credentials({
    password: password.value,
    username: username.value,
  });
  if (validation.error) {
    for (const issue of validation.error.issues) {
      const message = t(credentialsValidationMessageKey(issue), {
        maxLength:
          issue.field === "username"
            ? MAX_USERNAME_LENGTH
            : MAX_PASSWORD_LENGTH,
      });
      if (issue.field === "username" && usernameError.value === null) {
        usernameError.value = message;
      }
      if (issue.field === "password" && passwordError.value === null) {
        passwordError.value = message;
      }
    }

    await nextTick();
    if (usernameError.value) {
      usernameInputRef.value?.focus();
    } else {
      passwordInputRef.value?.focus();
    }
    return;
  }

  emit("confirmed", validation.data);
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
