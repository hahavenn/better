<template>
  <UiDialog
    v-model="model"
    :role="props.role"
    @cancel="emit('cancel')"
  >
    <h2 :id="titleId">{{ props.title }}</h2>

    <p
      v-if="props.description"
      :id="descriptionId"
    >
      {{ props.description }}
    </p>

    <div class="actions">
      <!-- Cancel button goes first: it receives focus when the dialog opens -->
      <UiButton
        style="width: auto"
        @click="onCancel"
      >
        {{ props.cancelLabel }}
      </UiButton>

      <UiButton
        style="width: auto"
        :palette="props.type === 'danger' ? 'red' : 'green'"
        @click="emit('confirm')"
      >
        {{ props.confirmLabel }}
      </UiButton>
    </div>
  </UiDialog>
</template>

<script
  lang="ts"
  setup
>
import { inject } from "vue";

import type { UiConfirmDialogProps } from "./types";

import {
  UiDialogDescriptionIdKey,
  UiDialogTitleIdKey,
} from "~/components/ui/Dialog/provideInject.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiDialog from "~/components/ui/Dialog/UiDialog.vue";

const props = withDefaults(defineProps<UiConfirmDialogProps>(), {
  role: "alertdialog",
  type: "confirm",
});

const emit = defineEmits<{
  cancel: [];
  confirm: [];
}>();

const model = defineModel<boolean>({
  required: true,
});

const titleId = inject(UiDialogTitleIdKey, "");

const descriptionId = inject(UiDialogDescriptionIdKey, "");

function onCancel() {
  model.value = false;
  emit("cancel");
}
</script>

<style scoped>
.actions {
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  gap: var(--s-4);
}
</style>
