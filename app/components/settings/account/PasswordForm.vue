<template>
  <SettingsSubsection
    :id="SETTINGS_SECTIONS.account.subsections.password.id"
    :title="$t(SETTINGS_SECTIONS.account.subsections.password.titleKey)"
  >
    <form
      :aria-describedby="displayedError ? formErrorId : undefined"
      @submit.prevent="updatePassword"
    >
      <UiInput
        autocomplete="username"
        v-model="username"
        :label="$t('user.username')"
        :label-visible="true"
        :readonly="true"
      />

      <UiInput
        autocomplete="current-password"
        ref="currentPasswordInputRef"
        v-model="currentPassword"
        :button="passwordButton(isCurrentPasswordVisible, 'current')"
        :highlight="currentPasswordError !== null"
        :icon="passwordIcon(isCurrentPasswordVisible)"
        :label="$t('user.password.current')"
        :label-visible="true"
        :placeholder="$t('user.password.current')"
        :required="true"
        :type="isCurrentPasswordVisible ? 'text' : 'password'"
        @btnClick="isCurrentPasswordVisible = !isCurrentPasswordVisible"
        @enter="newPasswordInputRef?.focus"
      />

      <UiInput
        autocomplete="new-password"
        ref="newPasswordInputRef"
        v-model="newPassword"
        :button="passwordButton(isNewPasswordVisible, 'new')"
        :highlight="newPasswordError !== null"
        :icon="passwordIcon(isNewPasswordVisible)"
        :label="t('new')"
        :label-visible="true"
        :placeholder="t('new')"
        :required="true"
        :type="isNewPasswordVisible ? 'text' : 'password'"
        @btnClick="isNewPasswordVisible = !isNewPasswordVisible"
        @enter="confirmationInputRef?.focus"
      />

      <UiInput
        autocomplete="new-password"
        ref="confirmationInputRef"
        v-model="confirmation"
        :button="passwordButton(isConfirmationVisible, 'confirmation')"
        :highlight="confirmationError !== null"
        :icon="passwordIcon(isConfirmationVisible)"
        :label="t('confirm_new')"
        :label-visible="true"
        :placeholder="t('confirm_new')"
        :required="true"
        :submit-on-enter="true"
        :type="isConfirmationVisible ? 'text' : 'password'"
        @btnClick="isConfirmationVisible = !isConfirmationVisible"
      />

      <UiButton
        data-action-log="user.password.change"
        :is-loading="isSubmitting"
        :palette="'green'"
        :type="'submit'"
        :use-thematic-palette="false"
      >
        {{ $t("action.save") }}
      </UiButton>

      <p
        class="form_error"
        role="alert"
        v-if="displayedError"
        :id="formErrorId"
      >
        {{ displayedError }}
      </p>
    </form>

    <UiAlert
      class="password_notice"
      type="warning"
    >
      <ul class="notice_list">
        <li>{{ t("change_notice.save") }}</li>
        <li>{{ t("change_notice.login") }}</li>
        <li>
          {{ t("change_notice.other_sessions") }}
        </li>
        <li>
          {{ t("change_notice.current_session") }}
        </li>
      </ul>
    </UiAlert>
  </SettingsSubsection>
</template>

<i18n
  lang="json"
  src="./PasswordForm.locales.json"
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
  useUserSession,
  watch,
} from "#imports";

import type { UiIconProps } from "~/components/ui/Icon/types";
import type { UiInputProps } from "~/components/ui/Input/types";
import type { UsersMeUpdateResponse } from "~~/shared/apiResponses/users/me/update.js";
import type { UserCredentialsValidationIssue } from "~~/shared/types/users.js";

import SETTINGS_SECTIONS from "~/constants/settings/sections";
import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  USERS_ENDPOINTS,
} from "~~/shared/constants/users.js";

import errorMessageKey from "~/utils/errors/errorMessageKey.js";
import credentialsValidationMessageKey from "~/utils/user/credentialsValidationMessageKey.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import useSafeFetch from "~/composables/useSafeFetch.ts";
import useToast from "~/composables/useToast.ts";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiInput from "~/components/ui/Input/UiInput.vue";

type PasswordField = "confirmation" | "current" | "new";

const { t } = useI18n({
  useScope: "local",
});
const request = useSafeFetch();
const toast = useToast();
const { fetch: fetchUserSession, user } = useUserSession();

const currentPasswordInputRef = useTemplateRef<InstanceType<typeof UiInput>>(
  "currentPasswordInputRef",
);
const newPasswordInputRef = useTemplateRef<InstanceType<typeof UiInput>>(
  "newPasswordInputRef",
);
const confirmationInputRef = useTemplateRef<InstanceType<typeof UiInput>>(
  "confirmationInputRef",
);
const formErrorId = useId();

const username = shallowRef(user.value?.username ?? "");
const currentPassword = shallowRef("");
const newPassword = shallowRef("");
const confirmation = shallowRef("");
const currentPasswordError = shallowRef<string | null>(null);
const newPasswordError = shallowRef<string | null>(null);
const confirmationError = shallowRef<string | null>(null);
const formError = shallowRef<string | null>(null);
const isCurrentPasswordVisible = shallowRef(false);
const isNewPasswordVisible = shallowRef(false);
const isConfirmationVisible = shallowRef(false);
const isSubmitting = shallowRef(false);

const displayedError = computed(
  () =>
    currentPasswordError.value ??
    newPasswordError.value ??
    confirmationError.value ??
    formError.value,
);

watch(user, (currentUser) => {
  username.value = currentUser?.username ?? "";
});
watch(currentPassword, () => {
  currentPasswordError.value = null;
  newPasswordError.value = null;
  formError.value = null;
});
watch(newPassword, () => {
  newPasswordError.value = null;
  confirmationError.value = null;
  formError.value = null;
});
watch(confirmation, () => {
  confirmationError.value = null;
  formError.value = null;
});

function passwordButton(
  visible: boolean,
  field: PasswordField,
): NonNullable<UiInputProps["button"]> {
  return {
    ariaLabel: visible
      ? t("hide_field", {
          field: t(`fields.${field}`),
        })
      : t("show_field", {
          field: t(`fields.${field}`),
        }),
    ariaPressed: visible,
    type: "button",
  };
}

function passwordIcon(visible: boolean): UiIconProps {
  return {
    icon: visible ? "visibility" : "visibility_off",
  };
}

function validationMessage(issue: UserCredentialsValidationIssue) {
  return t(credentialsValidationMessageKey(issue), {
    maxLength:
      issue.field === "username" ? MAX_USERNAME_LENGTH : MAX_PASSWORD_LENGTH,
  });
}

async function validate(): Promise<boolean> {
  currentPasswordError.value = null;
  newPasswordError.value = null;
  confirmationError.value = null;
  formError.value = null;

  const currentValidation = UsersValidator.verifyPassword({
    password: currentPassword.value,
  });
  if (!currentValidation.success) {
    currentPasswordError.value =
      currentValidation.error.issues[0]?.code === "too_big"
        ? t("auth.validation.password.too_long", {
            maxLength: MAX_PASSWORD_LENGTH,
          })
        : t("auth.validation.password.required");
  }

  const newValidation = UsersValidator.credentials({
    password: newPassword.value,
    username: username.value,
  });
  if (newValidation.error) {
    const issue = newValidation.error.issues.find(
      (validationIssue) => validationIssue.field === "password",
    );
    if (issue) {
      newPasswordError.value = validationMessage(issue);
    }
  }

  if (!confirmation.value) {
    confirmationError.value = t(
      "auth.validation.password_confirmation.required",
    );
  } else if (confirmation.value !== newPassword.value) {
    confirmationError.value = t(
      "auth.validation.password_confirmation.mismatch",
    );
  }

  if (currentPassword.value && currentPassword.value === newPassword.value) {
    newPasswordError.value = t("errors.unchanged");
  }

  if (
    currentPasswordError.value ||
    newPasswordError.value ||
    confirmationError.value
  ) {
    await nextTick();
    if (currentPasswordError.value) {
      currentPasswordInputRef.value?.focus();
    } else if (newPasswordError.value) {
      newPasswordInputRef.value?.focus();
    } else {
      confirmationInputRef.value?.focus();
    }
    return false;
  }

  return true;
}

async function updatePassword() {
  if (isSubmitting.value || !(await validate())) {
    return;
  }

  isSubmitting.value = true;
  const result = await request<UsersMeUpdateResponse>(
    USERS_ENDPOINTS.ME.PASSWORD,
    {
      body: {
        currentPassword: currentPassword.value,
        password: newPassword.value,
      },
      method: "PATCH",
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
      currentPasswordError.value = t("user.errors.incorrect_current_password");
      await nextTick();
      currentPasswordInputRef.value?.focus();
    } else if (result.error.code === 409) {
      newPasswordError.value = t("errors.unchanged");
      await nextTick();
      newPasswordInputRef.value?.focus();
    } else if (result.error.code !== 401) {
      formError.value = t(errorMessageKey(result.error.code));
    }
    return;
  }

  await fetchUserSession();
  currentPassword.value = "";
  newPassword.value = "";
  confirmation.value = "";
  isCurrentPasswordVisible.value = false;
  isNewPasswordVisible.value = false;
  isConfirmationVisible.value = false;
  isSubmitting.value = false;
  toast.show({
    description: t("success"),
    type: "success",
  });
}
</script>

<style scoped>
form {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--s-6);

  .form_error {
    color: var(--plt-red-text-default);
  }

  @media (width >= 80rem) {
    grid-template-columns: 1fr 1fr;
    align-items: end;

    & > .ui_button,
    .form_error {
      grid-column: 1 / -1;
    }
  }
}

.password_notice {
  margin-block-start: var(--s-6);

  .notice_list {
    display: grid;
    gap: var(--s-2);
    padding-inline-start: var(--s-8);

    li {
      list-style: disc;
    }
  }
}
</style>
