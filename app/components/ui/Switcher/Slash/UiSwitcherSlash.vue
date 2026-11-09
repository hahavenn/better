<template>
  <fieldset>
    <legend class="a11y_visible">{{ props.title }}</legend>
    <template
      v-for="(o, i) in props.options"
      :key="o.value"
    >
      <button
        type="button"
        :class="{
          active: o.value === active.value,
        }"
        :disabled="props.disabled"
        @click="
          () => {
            active = o;
          }
        "
        @keyup.enter="
          () => {
            active = o;
          }
        "
      >
        {{ o.name }}
      </button>

      <span
        aria-hidden="true"
        v-if="i !== props.options.length - 1"
      >
        |
      </span>
    </template>
  </fieldset>
</template>

<script
  lang="ts"
  setup
>
import type { SwitcherOption } from "./types";

const props = defineProps<{
  options: SwitcherOption[];

  /**
   * Title of options group. Used for a11y
   */
  title: string;

  /**
   * Disabled state for all options
   *
   * @description
   * Sets the `disabled` boolean attribute to each option button
   * (rendered as `disabled` when `true`, omitted when `false`)
   * and applies disabled palette styles
   */
  disabled?: boolean;
}>();

const active = defineModel<SwitcherOption>({
  required: true,
});
</script>

<style scoped>
fieldset {
  display: flex;
  gap: var(--s-3);
  align-items: center;
  border: none;
}

button {
  position: relative;

  padding: var(--s-3);
  color: var(--plt-neutral-text-default);
  background-color: transparent;

  border: var(--s-1) solid transparent;
  border-radius: var(--br-1);

  &.active,
  &:focus {
    background-color: var(--plt-neutral-bg-active);
    border-color: var(--plt-neutral-border-active);
    color: var(--plt-neutral-text-active);
  }

  &:not(.active):not(:disabled) {
    cursor: pointer;

    @media (hover: hover) {
      &:hover {
        background-color: var(--plt-neutral-bg-hover);

        color: var(--plt-neutral-text-hover);
      }
    }
  }

  &:disabled {
    cursor: not-allowed;
    color: var(--plt-neutral-text-disabled);
  }

  /* active option keeps its highlight, but with disabled palette */
  &.active:disabled {
    background-color: var(--plt-neutral-bg-disabled);
    border-color: var(--plt-neutral-border-disabled);
  }
}

button ~ span {
  font-weight: 500;
}
</style>
