<template>
  <SettingsSubsection :title="$t('settings.account.username.title')">
    <p class="current_username">
      {{ $t("settings.account.username.current") }}:
      <strong>{{ user?.username }}</strong>
    </p>

    <form
      :aria-describedby="displayedError ? formErrorId : undefined"
      @submit.prevent="prepareSubmit"
    >
      <UiInput
        autocomplete="off"
        ref="usernameInputRef"
        v-model="username"
        :highlight="usernameError !== null"
        :label="$t('settings.account.username.new')"
        :label-visible="true"
        :placeholder="$t('settings.account.username.new')"
        :required="true"
        @enter="confirmationInputRef?.focus"
      />

      <UiInput
        autocomplete="off"
        ref="confirmationInputRef"
        v-model="confirmation"
        :highlight="confirmationError !== null"
        :label="$t('settings.account.username.confirm')"
        :label-visible="true"
        :placeholder="$t('settings.account.username.confirm')"
        :required="true"
        :submit-on-enter="true"
      />

      <UiButton
        data-action-log="user.username.change"
        :is-loading="isSubmitting"
        :palette="'green'"
        :type="'submit'"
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
      class="username_notice"
      type="warning"
    >
      <ul class="notice_list">
        <li>{{ $t("settings.account.username.change_notice.save") }}</li>
        <li>{{ $t("settings.account.username.change_notice.release") }}</li>
        <li>{{ $t("settings.account.username.change_notice.login") }}</li>
        <li>
          {{ $t("settings.account.username.change_notice.other_sessions") }}
        </li>
        <li>
          {{ $t("settings.account.username.change_notice.current_session") }}
        </li>
      </ul>
    </UiAlert>

    <PasswordConfirmDialog
      v-model="isPasswordDialogOpen"
      @confirmed="updateUsername"
    />
  </SettingsSubsection>
</template>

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

import type { UsersMeUpdateResponse } from "~~/shared/apiResponses/users/me/update.js";
import type { UserCredentialsValidationIssue } from "~~/shared/types/users.js";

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
import PasswordConfirmDialog from "~/components/user/PasswordConfirmDialog.vue";

const { t } = useI18n();
const request = useSafeFetch();
const toast = useToast();
const { fetch: fetchUserSession, user } = useUserSession();

const usernameInputRef =
  useTemplateRef<InstanceType<typeof UiInput>>("usernameInputRef");
const confirmationInputRef = useTemplateRef<InstanceType<typeof UiInput>>(
  "confirmationInputRef",
);
const formErrorId = useId();

const username = shallowRef("");
const confirmation = shallowRef("");
const usernameError = shallowRef<string | null>(null);
const confirmationError = shallowRef<string | null>(null);
const formError = shallowRef<string | null>(null);
const isPasswordDialogOpen = shallowRef(false);
const isSubmitting = shallowRef(false);

const displayedError = computed(
  () => usernameError.value ?? confirmationError.value ?? formError.value,
);

watch(username, () => {
  usernameError.value = null;
  confirmationError.value = null;
  formError.value = null;
});
watch(confirmation, () => {
  confirmationError.value = null;
  formError.value = null;
});

function validationMessage(issue: UserCredentialsValidationIssue) {
  return t(credentialsValidationMessageKey(issue), {
    maxLength:
      issue.field === "username" ? MAX_USERNAME_LENGTH : MAX_PASSWORD_LENGTH,
  });
}

async function prepareSubmit() {
  if (isSubmitting.value) {
    return;
  }

  usernameError.value = null;
  confirmationError.value = null;
  formError.value = null;

  const validation = UsersValidator.credentials({
    password: "valid",
    username: username.value,
  });
  if (validation.error) {
    const issue = validation.error.issues.find(
      (validationIssue) => validationIssue.field === "username",
    );
    if (issue) {
      usernameError.value = validationMessage(issue);
    }
  }

  if (!confirmation.value) {
    confirmationError.value = t(
      "settings.account.username.errors.confirmation_required",
    );
  } else if (confirmation.value !== username.value) {
    confirmationError.value = t(
      "settings.account.username.errors.confirmation_mismatch",
    );
  }

  if (username.value === user.value?.username) {
    usernameError.value = t("settings.account.username.errors.unchanged");
  }

  if (usernameError.value || confirmationError.value) {
    await nextTick();
    if (usernameError.value) {
      usernameInputRef.value?.focus();
    } else {
      confirmationInputRef.value?.focus();
    }
    return;
  }

  isPasswordDialogOpen.value = true;
}

async function updateUsername(password: string) {
  isSubmitting.value = true;
  const result = await request<UsersMeUpdateResponse>(
    USERS_ENDPOINTS.ME.USERNAME,
    {
      body: {
        password,
        username: username.value,
      },
      method: "PATCH",
    },
    {
      onError: "silent",
    },
  );

  if (!result.ok) {
    isSubmitting.value = false;
    if (result.error.code === 409) {
      usernameError.value = t("auth.errors.username_taken");
      await nextTick();
      usernameInputRef.value?.focus();
    } else if (result.error.code !== 401) {
      formError.value =
        result.error.code === 403
          ? t("user.errors.incorrect_current_password")
          : t(errorMessageKey(result.error.code));
    }
    return;
  }

  await fetchUserSession();
  username.value = "";
  confirmation.value = "";
  isSubmitting.value = false;
  toast.show({
    description: t("settings.account.username.success"),
    type: "success",
  });
}
</script>

<style scoped>
.current_username {
  margin-block-end: var(--s-3);
}

form {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--s-6);

  .form_error {
    color: var(--plt-red-text-default);
  }

  @media (width >= 80rem) {
    grid-template-columns: 1fr 1fr auto;
    align-items: end;

    .form_error {
      grid-column: 1 / -1;
    }
  }
}

.username_notice {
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
