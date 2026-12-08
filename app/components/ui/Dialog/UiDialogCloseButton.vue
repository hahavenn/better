<template>
  <UiButton
    palette="red"
    :aria-label="t('close')"
    :data-action-log="props.actionLog"
    :disabled="props.disabled"
    :icon="{
      icon: 'close',
      fixedState: true,
      palette: 'red',
      state: 'active',
    }"
    :no-background="true"
    :square="true"
    :title="t('close')"
    :use-thematic-palette="false"
    @click="emit('click', $event)"
  />
</template>

<i18n
  lang="json"
  src="./UiDialogCloseButton.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import type { UiDialogCloseButtonProps } from "./types.js";

import UiButton from "~/components/ui/Button/UiButton.vue";

const props = withDefaults(defineProps<UiDialogCloseButtonProps>(), {
  disabled: false,
});
const emit = defineEmits<{
  click: [
    event: MouseEvent,
  ];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>
