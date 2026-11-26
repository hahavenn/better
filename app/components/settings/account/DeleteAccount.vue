<template>
  <SettingsSubsection
    :id="SETTINGS_SECTIONS.account.subsections.delete.id"
    :title="$t(SETTINGS_SECTIONS.account.subsections.delete.titleKey)"
  >
    <UiAlert type="warning">
      {{ t("warning") }}
    </UiAlert>

    <UiButton
      class="delete_button"
      data-action-log="user.account.delete.request"
      :palette="'red'"
      :use-thematic-palette="false"
      @click="isWarningDialogOpen = true"
    >
      {{ t("action") }}
    </UiButton>

    <UiConfirmDialog
      confirm-action-log="user.account.delete.confirm"
      type="danger"
      v-model="isWarningDialogOpen"
      :cancel-label="$t('action.cancel')"
      :confirm-label="$t('action.delete')"
      :description="t('confirm.description')"
      :title="t('confirm.title')"
      @confirm="continueToCredentials"
    />

    <LoginPasswordConfirmDialog
      v-model="isCredentialsDialogOpen"
      :error="formError"
      :is-loading="isSubmitting"
      @cancel="formError = null"
      @change="formError = null"
      @confirmed="deleteAccount"
    />
  </SettingsSubsection>
</template>

<i18n
  lang="json"
  src="./DeleteAccount.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  navigateTo,
  shallowRef,
  useI18n,
  useLocaleRoute,
  useUserSession,
} from "#imports";

import type { UserCredentials } from "~~/shared/types/users.js";

import PATHS from "~/constants/app/paths.js";
import SETTINGS_SECTIONS from "~/constants/settings/sections";
import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import errorMessageKey from "~/utils/errors/errorMessageKey.js";

import useSpacesStore from "~/stores/spaces/index.js";

import useSafeFetch from "~/composables/useSafeFetch.ts";
import useToast from "~/composables/useToast.ts";

import SettingsSubsection from "~/components/settings/SettingsSubsection.vue";
import UiAlert from "~/components/ui/Alert/UiAlert.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";
import LoginPasswordConfirmDialog from "~/components/user/LoginPasswordConfirmDialog.vue";

const { t } = useI18n({
  useScope: "local",
});
const localeRoute = useLocaleRoute();
const request = useSafeFetch();
const toast = useToast();
const { clear: clearUserSession } = useUserSession();
const spacesStore = useSpacesStore();

const isWarningDialogOpen = shallowRef(false);
const isCredentialsDialogOpen = shallowRef(false);
const isSubmitting = shallowRef(false);
const formError = shallowRef<string | null>(null);

function continueToCredentials() {
  isWarningDialogOpen.value = false;
  isCredentialsDialogOpen.value = true;
}

async function deleteAccount(credentials: UserCredentials) {
  if (isSubmitting.value) {
    return;
  }

  formError.value = null;
  isSubmitting.value = true;
  const result = await request(
    USERS_ENDPOINTS.ME.DELETE,
    {
      body: credentials,
      method: "DELETE",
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
    if (result.error.code !== 401) {
      formError.value =
        result.error.code === 403
          ? t("errors.credentials")
          : t(errorMessageKey(result.error.code));
    }
    return;
  }

  await clearUserSession();
  spacesStore.reset();
  toast.show({
    description: t("success"),
    type: "success",
  });
  await navigateTo(
    localeRoute({
      path: PATHS.HOME,
    }),
  );
}
</script>

<style scoped>
.delete_button {
  width: auto;
  margin-block-start: var(--s-6);
}
</style>
