<template>
  <UiDialog
    v-model="model"
    :has-description="Boolean(props.description)"
    :is-loading="props.isLoading"
    :role="props.role"
    @cancel="emit('cancel')"
  >
    <template #default="{ descriptionId, titleId }">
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
          no-background
          palette="neutral"
          style="width: auto;"
          ref="cancelBtnRef"
          :disabled="props.isLoading"
          :use-thematic-palette="false"
          @click="onCancel"
          @keydown="onButtonKeydown($event, 'cancel')"
        >
          {{ props.cancelLabel }}
        </UiButton>

        <UiButton
          style="width: auto;"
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
      </div>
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
 * Move focus between the action buttons with arrow keys
 *
 * @description
 * ArrowRight on the cancel button focuses the confirm button and vice versa.
 * Pressing an arrow at the edge (ArrowLeft on cancel, ArrowRight on confirm)
 * does nothing — focus stays where it is, no wrapping
 *
 * @param event - Keydown event on one of the action buttons
 * @param button - The button the event was fired on
 */
function onButtonKeydown(event: KeyboardEvent, button: "cancel" | "confirm") {
  if (
    (button === "cancel" && event.key !== "ArrowRight") ||
    (button === "confirm" && event.key !== "ArrowLeft")
  ) {
    return;
  }

  event.preventDefault();

  const target = button === "cancel" ? confirmBtnRef.value : cancelBtnRef.value;
  target?.focus();
}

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
