<template>
  <UiButton
    :aria-label="label ?? t('confirm_tool')"
    :disabled="!canConfirm"
    :icon="{
      icon: 'check',
    }"
    :square="true"
    :title="label ?? t('confirm_tool')"
    @click="$emit('confirm')"
  />
</template>

<i18n
  lang="json"
  src="./UiImageEditorToolConfirmation.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import UiButton from "~/components/ui/Button/UiButton.vue";

defineProps<{
  canConfirm: boolean;
  label?: string | undefined;
}>();
defineEmits<{
  confirm: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>
