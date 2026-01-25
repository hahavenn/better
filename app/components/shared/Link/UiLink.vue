<template>
  <NuxtLink
    :target="props.target"
    :to="props.to"
    :rel="props.rel?.join(' ')"
    :title="props.title"
    :aria-label="props.title"
  >
    <slot></slot>
  </NuxtLink>
</template>

<script lang="ts" setup>
const props = withDefaults(defineProps<{
  to: string;
  target?: "_blank" | "_self";
  title?: string;
  rel?: string[];
}>(), {
  target: "_self",
})
</script>
