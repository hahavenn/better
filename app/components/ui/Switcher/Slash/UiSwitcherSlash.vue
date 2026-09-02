<template>
  <fieldset>
    <legend
      class="a11y_visible"
      :aria-label="props.title"
    ></legend>
    <template
      v-for="(o, i) in props.options"
      :key="o.value"
    >
      <button
        type="button"
        :class="{
          active: o.value === active.value
        }"
        @click="() => { active = o }"
        @keyup.enter="() => { active = o }"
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
  background-color: transparent;

  border: var(--s-1) solid transparent;
  border-radius: var(--br-1);

  span {
    font-size: var(--s-9);
    color: var(--plt-neutral-text-default);
  }

  &.active,
  &:focus {
    background-color: var(--plt-neutral-bg-active);
    border-color: var(--plt-neutral-border-active);

    span {
      color: var(--plt-neutral-text-active);
    }
  }

  &:not(.active) {
    cursor: pointer;

    @media (hover: hover) {
      &:hover {
        background-color: var(--plt-neutral-bg-hover);

        span {
          color: var(--plt-neutral-text-hover);
        }
      }
    }
  }
}

button ~ span {
  font-weight: 500;
}
</style>
