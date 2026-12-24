<template>
  <div class="settings arrow_settings">
    <UiButton
      :aria-label="t('curved')"
      :aria-pressed="curved"
      :icon="{
        icon: 'curve',
      }"
      :is-active="curved"
      :no-background="!curved"
      :no-border="!curved"
      :square="true"
      :title="t('curved')"
      @click="$emit('toggle-curve')"
    />
    <UiButton
      :aria-label="t('double_head')"
      :aria-pressed="doubleHead"
      :icon="{
        icon: 'arrow_range',
      }"
      :is-active="doubleHead"
      :no-background="!doubleHead"
      :no-border="!doubleHead"
      :square="true"
      :title="t('double_head')"
      @click="$emit('toggle-style', 'doubleHead')"
    />
    <UiButton
      :aria-label="t('dashed')"
      :aria-pressed="dashed"
      :icon="{
        icon: 'dash_line',
      }"
      :is-active="dashed"
      :no-background="!dashed"
      :no-border="!dashed"
      :square="true"
      :title="t('dashed')"
      @click="$emit('toggle-style', 'dashed')"
    />
    <slot />
    <UiImageEditorToolConfirmation
      :can-confirm="canConfirm"
      :label="t('finish_arrow')"
      @confirm="$emit('confirm')"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./UiImageEditorArrowSettings.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiImageEditorToolConfirmation from "./UiImageEditorToolConfirmation.vue";

defineProps<{
  curved: boolean;
  doubleHead: boolean;
  dashed: boolean;
  canConfirm: boolean;
}>();
defineEmits<{
  "toggle-curve": [];
  "toggle-style": [
    style: "doubleHead" | "dashed",
  ];
  confirm: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>

<style scoped>
.settings {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--s-4) var(--s-2);
  @media (width < 48rem) {
    flex-wrap: nowrap;
    min-width: 0;
    :deep(.stroke_setting) {
      flex-shrink: 1;
      min-width: 0;
    }
  }
}
</style>
