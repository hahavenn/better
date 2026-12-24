<template>
  <UiButton
    no-background
    :data-action-log="props.createActionLog"
    :disabled="props.pending"
    :icon="{
      icon: 'add',
    }"
    @click="emit('create')"
  >
    {{ t("create") }}
  </UiButton>
  <UiSelect
    label-visible
    listbox-fixed
    required
    v-if="props.options.length"
    v-model="destination"
    :disabled="props.pending"
    :label="t(props.operation)"
    :options="props.options"
  />
</template>

<i18n
  lang="json"
  src="./SpaceTransferFields.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types.js";
import type { TransferOperation } from "./types.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiSelect from "~/components/ui/Select/UiSelect.vue";

const props = defineProps<{
  /**
   * Semantic log target for the creation button.
   */
  createActionLog: string;
  /**
   * Action that determines the destination label.
   */
  operation: TransferOperation;
  /**
   * Eligible spaces. An empty list leaves only creation available.
   */
  options: UiSelectOption[];
  /**
   * Prevent changes while submitting the transfer.
   */
  pending: boolean;
}>();

const destination = defineModel<UiSelectOption | null>({
  required: true,
});
const emit = defineEmits<{
  create: [];
}>();
const { t } = useI18n({
  useScope: "local",
});
</script>
