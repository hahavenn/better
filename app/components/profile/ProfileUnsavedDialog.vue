<template>
  <UiConfirmDialog
    confirm-action-log="profile.changes.discard"
    type="danger"
    v-model="draftStore.isConfirmationOpen"
    :cancel-label="t('stay')"
    :confirm-label="t('leave')"
    :description="t('description')"
    :title="t('title')"
    @cancel="draftStore.resolveDiscard(false)"
    @confirm="draftStore.resolveDiscard(true)"
  />
</template>
<i18n
  lang="json"
  src="./ProfileUnsavedDialog.locales.json"
></i18n>
<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import useProfileDraftStore from "~/stores/profile/draft.js";

import UiConfirmDialog from "~/components/ui/ConfirmDialog/UiConfirmDialog.vue";

const draftStore = useProfileDraftStore();
const { t } = useI18n({
  useScope: "local",
});
</script>
