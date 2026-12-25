<template>
  <div
    class="ui_tag text_small"
    :class="{
      high_contrast_on_dark: props.highContrastOnDark,
      with_icon: props.icon,
      icon_only: isIconOnly,
    }"
    :style="{
      '--ui-tag-background': `var(--plt-${props.palette}-bg-active)`,
      '--ui-tag-color': `var(--plt-${props.palette}-text-default)`,
      '--ui-tag-accent': `var(--plt-${props.palette}-surface-text-active)`,
    }"
    :title="isIconOnly ? props.label : undefined"
  >
    <UiIcon
      on-fill
      v-if="props.icon"
      :icon="props.icon"
      :palette="props.palette"
      :scale="0.75"
    />
    <span
      :class="{
        a11y_visible: isIconOnly,
      }"
      >{{
        props.label
      }}</span
    >
  </div>
</template>

<script
  lang="ts"
  setup
>
import { computed } from "vue";

import type { UiTagProps } from "./types.js";

import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const props = withDefaults(defineProps<UiTagProps>(), {
  palette: "neutral",
  highContrastOnDark: false,
  iconOnly: false,
});
const isIconOnly = computed(() => props.iconOnly && Boolean(props.icon));
</script>

<style scoped>
.ui_tag {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  gap: var(--s-2);
  padding: var(--s-2) var(--s-6);
  border-radius: var(--br-2);
  background-color: var(--ui-tag-background);
  color: var(--ui-tag-color);
  white-space: nowrap;

  @media (prefers-color-scheme: dark) {
    &.high_contrast_on_dark {
      background-color: color-mix(
        in srgb,
        var(--ui-tag-accent) 85%,
        var(--ui-tag-background)
      );
      color: var(--surface-default);
      --ui-icon-hover-color: currentColor;
    }
  }

  &.with_icon {
    padding-inline-start: var(--s-3);
  }

  &.icon_only {
    padding: var(--s-2);
  }
}
</style>
