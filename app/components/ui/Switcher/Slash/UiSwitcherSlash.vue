<template>
  <fieldset>
    <legend class="a11y_visible" :aria-label="props.title"></legend>
      <template v-for="(o, i) in props.options" :key="o.value">
        <label 
          @click="active = o"
          @keyup.enter="active = o"
          :class="{
            active: o.value === active.value
          }"
          :aria-label="o.name"
          tabindex="0"
        >
          <input 
            aria-hidden="true"
            name="colorOption" 
            type="radio"
          />
          
          <span aria-hidden="true">{{ o.name }}</span>
        </label>
        <span v-if="i !== props.options.length - 1" aria-hidden="true"> | </span>
      </template>
  </fieldset>
</template>

<script lang="ts" setup>
import type { SwitcherOption } from './types';

const props = defineProps<{
  options: SwitcherOption[],
  
  /**
   * Title of options group. Used for a11y
   */
  title: string,
}>()

const active = defineModel<SwitcherOption>({ required: true })
</script>

<style scoped>
fieldset {
  border: none;

  display: flex;
  align-items: center;
  gap: var(--s-3);
}

label {
  span {
    font-size: var(--s-9);
    color: var(--plt-neutral-text-default);
  }

  padding: var(--s-3);

  border: var(--s-1) solid transparent;
  border-radius: var(--s-4);
  

  &.active, &:focus {
    border-color: var(--plt-neutral-border-active);
    background-color: var(--plt-neutral-bg-active);
    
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

label ~ span {
  font-weight: 500;
}

input {
  display: none;
}
</style>