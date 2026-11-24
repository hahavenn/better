<template>
  <UiLinkButton
    class="empty_state_action"
    v-if="props.to !== undefined"
    :icon="{
      icon: 'add',
      scale: 1.5,
    }"
    :to="props.to"
    :use-thematic-palette="props.useThematicPalette"
  >
    <span class="empty_state_text">
      <strong>{{ props.title }}</strong>
      <span>{{ props.actionLabel }}</span>
    </span>
  </UiLinkButton>

  <UiButton
    class="empty_state_action"
    v-else
    :icon="{
      icon: 'add',
      scale: 1.5,
    }"
    :use-thematic-palette="props.useThematicPalette"
    @click="emit('activate')"
  >
    <span class="empty_state_text">
      <strong>{{ props.title }}</strong>
      <span>{{ props.actionLabel }}</span>
    </span>
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
import type { EmptyStateActionProps } from "./types.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";

const props = withDefaults(defineProps<EmptyStateActionProps>(), {
  useThematicPalette: true,
});
const emit = defineEmits<{
  /** Ask the owning feature to run its local empty-state action. */
  activate: [];
}>();
</script>

<style scoped>
.empty_state_action {
  height: auto;
  min-height: var(--s-21);
  padding: var(--s-10);

  border-style: dashed;
  border-radius: var(--br-3);
  white-space: normal;

  & :deep(.content) {
    flex-direction: column;
    gap: var(--s-6);
  }

  .empty_state_text {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);

    text-align: center;
  }
}
</style>
