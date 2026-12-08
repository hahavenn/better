<template>
  <UiDialog
    v-model="model"
    :has-description="Boolean(props.description)"
    :is-loading="props.isLoading"
    :role="props.role"
    @cancel="emit('cancel')"
  >
    <template #header="{ titleId }">
      <h2 :id="titleId">{{ props.title }}</h2>
    </template>
    <template
      v-if="props.description"
      #default="{ descriptionId }"
    >
      <p :id="descriptionId">
        {{ props.description }}
      </p>
    </template>
    <template #actions>
      <UiButton
        autofocus
        no-background
        palette="neutral"
        ref="cancelBtnRef"
        :disabled="props.isLoading"
        :use-thematic-palette="false"
        @click="onCancel"
        @keydown="onButtonKeydown($event, 'cancel')"
      >
        {{ props.cancelLabel }}
      </UiButton>
    </template>
    <template #primary-action>
      <UiButton
        ref="confirmBtnRef"
        :data-action-log="props.confirmActionLog"
        :is-loading="props.isLoading"
        :palette="props.type === 'danger' ? 'red' : 'green'"
        :use-thematic-palette="false"
        @click="emit('confirm')"
        @keydown="onButtonKeydown($event, 'confirm')"
      >
        {{ props.confirmLabel }}
      </UiButton>
    </template>
  </UiDialog>
</template>

<script
  lang="ts"
  setup
>
import { useTemplateRef } from "vue";

import type { UiConfirmDialogProps } from "./types";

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

const cancelBtnRef =
  useTemplateRef<InstanceType<typeof UiButton>>("cancelBtnRef");

const confirmBtnRef =
  useTemplateRef<InstanceType<typeof UiButton>>("confirmBtnRef");

/**
 * Move focus between actions in their current DOM order.
 *
 * @description
 * Right/Down move forward and Left/Up move backward without wrapping.
 * The native order follows the mobile column or the wider footer row.
 *
 * @param event - Keydown event on one of the action buttons.
 * @param button - Action that currently owns keyboard focus.
 */
function onButtonKeydown(event: KeyboardEvent, button: "cancel" | "confirm") {
  const current = event.currentTarget;
  const target = button === "cancel" ? confirmBtnRef.value : cancelBtnRef.value;
  const targetElement = target?.$el;
  if (
    !(current instanceof HTMLElement && targetElement instanceof HTMLElement)
  ) {
    return;
  }
  const backward =
    current.compareDocumentPosition(targetElement) ===
    Node.DOCUMENT_POSITION_PRECEDING;
  const keys = backward
    ? [
        "ArrowLeft",
        "ArrowUp",
      ]
    : [
        "ArrowRight",
        "ArrowDown",
      ];
  if (!keys.includes(event.key)) {
    return;
  }
  event.preventDefault();
  target?.focus();
}

function onCancel() {
  model.value = false;
  emit("cancel");
}
</script>
