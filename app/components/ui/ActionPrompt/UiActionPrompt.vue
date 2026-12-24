<template>
  <Teleport
    to="body"
    :disabled="props.inline"
  >
    <UiTransitionFade leave>
      <section
        class="ui_action_prompt"
        v-if="model"
        :aria-busy="props.pendingAction ? 'true' : undefined"
        :aria-label="props.label"
        :class="{
          inline: props.inline,
        }"
      >
        <div class="content">
          <slot />
        </div>

        <div class="actions">
          <UiButton
            no-background
            palette="neutral"
            :disabled="isActionBlocked || props.secondaryDisabled"
            :is-loading="props.pendingAction === 'secondary'"
            :use-thematic-palette="false"
            @click="onAction('secondary')"
          >
            <slot name="secondary" />
          </UiButton>

          <UiButton
            palette="green"
            :disabled="isActionBlocked || props.primaryDisabled"
            :is-loading="props.pendingAction === 'primary'"
            :use-thematic-palette="false"
            @click="onAction('primary')"
          >
            <slot name="primary" />
          </UiButton>
        </div>
      </section>
    </UiTransitionFade>
  </Teleport>
</template>

<script
  lang="ts"
  setup
>
import { computed, nextTick, shallowRef, watch } from "vue";

import type { UiActionPromptAction, UiActionPromptProps } from "./types.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiTransitionFade from "~/components/ui/TransitionFade/UiTransitionFade.vue";

const props = withDefaults(defineProps<UiActionPromptProps>(), {
  inline: false,
  pendingAction: null,
  primaryDisabled: false,
  secondaryDisabled: false,
});

const emit = defineEmits<{
  primary: [];
  secondary: [];
}>();

const model = defineModel<boolean>({
  required: true,
});

const isHandling = shallowRef(false);
const isActionBlocked = computed(
  () => isHandling.value || props.pendingAction !== null,
);

/**
 * Emit one action while preventing repeated activation in the same render turn
 *
 * @param action - Selected prompt action
 */
async function onAction(action: UiActionPromptAction) {
  if (isActionBlocked.value) {
    return;
  }

  isHandling.value = true;
  if (action === "primary") {
    emit("primary");
  } else {
    emit("secondary");
  }

  await nextTick();
  if (props.pendingAction === null) {
    isHandling.value = false;
  }
}

watch(
  () => props.pendingAction,
  (pendingAction) => {
    if (pendingAction === null) {
      isHandling.value = false;
    }
  },
);
</script>

<style scoped>
.ui_action_prompt {
  position: fixed;
  right: var(--s-6);
  bottom: var(--s-6);
  z-index: var(--z-dialog);

  display: flex;
  flex-direction: column;
  gap: var(--s-8);

  width: calc(100% - var(--s-12));
  max-width: 24rem;
  padding: var(--s-8);

  background-color: var(--surface-default);
  border: var(--s-1) solid var(--plt-neutral-border-default);
  border-radius: var(--br-3);
  box-shadow: var(--shadow-1);

  &.inline {
    position: static;
    z-index: auto;
    width: 100%;
    max-width: none;
    transform: none;
    box-shadow: none;
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: var(--s-5);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-5);
    justify-content: flex-end;

    > * {
      width: auto;
    }
  }

  @media (width < 80rem) {
    right: auto;
    left: 50%;

    transform: translateX(-50%);
  }

  @media (width < 48rem) {
    .actions {
      > * {
        flex: 1 1 auto;
      }
    }
  }
}
</style>
