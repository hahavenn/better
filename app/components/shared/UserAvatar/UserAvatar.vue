<template>
  <span
    class="user_avatar"
    :aria-hidden="props.decorative ? true : undefined"
    :aria-label="props.decorative ? undefined : props.label"
    :class="{
      inherit_color: props.inheritColor,
    }"
    :role="props.decorative ? undefined : 'img'"
    :style="{
      width: `var(${props.size})`,
      height: `var(${props.size})`,
      borderRadius: `${AVATAR_RADIUS_RATIO * 100}%`,
    }"
  >
    <img
      alt=""
      v-if="props.src && failedSource !== props.src"
      :key="props.src"
      ref="imageRef"
      :src="props.src"
    >
    <UiIcon
      icon="account_circle"
      v-else
    />
  </span>
</template>
<script
  lang="ts"
  setup
>
import { shallowRef, useTemplateRef, watch } from "vue";
import { useEventListener } from "#imports";

import type { UserAvatarProps } from "./types.js";

import { AVATAR_RADIUS_RATIO } from "~~/shared/constants/avatars.js";

import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const props = withDefaults(defineProps<UserAvatarProps>(), {
  size: "--s-12",
  decorative: false,
  inheritColor: false,
});
const imageRef = useTemplateRef<HTMLImageElement>("imageRef");
const failedSource = shallowRef<string | null>(null);
useEventListener(imageRef, "error", (event) => {
  if (
    event.target instanceof HTMLImageElement &&
    event.target.getAttribute("src") === props.src
  ) {
    failedSource.value = props.src;
  }
});
watch(
  () => props.src,
  () => {
    failedSource.value = null;
  },
);
</script>
<style scoped>
.user_avatar {
  display: inline-flex;
  flex: 0 0 auto;
  overflow: hidden;
  vertical-align: middle;
  img,
  :deep(.ui_icon),
  :deep(svg) {
    width: 100%;
    height: 100%;
  }
  img {
    display: block;
    object-fit: cover;
  }
  &.inherit_color :deep(.ui_icon svg) {
    fill: currentColor !important;
  }
}
</style>
