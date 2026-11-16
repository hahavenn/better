<template>
  <li
    class="ui_navigation_item"
    :class="{
      active: isActive,
      nested: isNested,
    }"
  >
    <UiLinkButton
      class="section_link"
      v-if="!isNested"
      :aria-current="isActive ? (isLocation ? 'location' : 'page') : undefined"
      :content-align="'left'"
      v-bind="
        props.icon
          ? {
              icon: props.icon,
            }
          : {}
      "
      :is-active="isActive"
      :no-background="true"
      :no-border="!isActive"
      :to="props.to"
      @click.capture="openDestination"
    >
      <span><slot></slot></span>
      <UiIcon
        class="current_marker"
        icon="check"
        v-if="isActive"
        :scale="0.8"
      />
    </UiLinkButton>

    <NuxtLink
      class="subsection_link text_small"
      v-else
      :aria-current="isActive ? 'location' : undefined"
      :class="{
        current: isActive,
      }"
      :to="props.to"
      @click.capture="openDestination"
    >
      <UiIcon
        v-if="props.icon"
        v-bind="props.icon"
      />
      <span><slot></slot></span>
      <UiIcon
        class="current_marker"
        icon="check"
        v-if="isActive"
        :scale="0.8"
      />
    </NuxtLink>

    <ul
      class="children"
      v-if="slots.children"
    >
      <slot name="children"></slot>
    </ul>
  </li>
</template>

<script
  lang="ts"
  setup
>
import {
  computed,
  inject,
  onMounted,
  provide,
  shallowRef,
  type VNode,
} from "vue";
import { useRoute, useRouter } from "#imports";

import type { UiNavigationItemProps } from "./types.js";

import { UiNavigationKey, UiNavigationNestedKey } from "./provideInject.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const props = defineProps<UiNavigationItemProps>();
const slots = defineSlots<{
  default: () => VNode[];
  children?: () => VNode[];
}>();
const navigation = inject(UiNavigationKey);
const isNested = inject(UiNavigationNestedKey, false);

if (!navigation) {
  throw new Error("UiNavigationItem must be used inside UiNavigation");
}

const { isNavigating, navigate } = navigation;

provide(UiNavigationNestedKey, true);

const route = useRoute();
const router = useRouter();
const isMounted = shallowRef(false);
const destination = computed(() => router.resolve(props.to));
const isLocation = computed(() => isNested || destination.value.hash !== "");
const isActive = computed(
  () =>
    route.path === destination.value.path &&
    (!isLocation.value ||
      (isMounted.value && route.hash === destination.value.hash)),
);

onMounted(() => {
  isMounted.value = true;
});

/**
 * Accept ordinary link activation before NuxtLink starts its own transition.
 *
 * @param event - Link activation event
 * @return Nothing
 */
function openDestination(event: MouseEvent) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return;
  }

  event.preventDefault();

  if (isNavigating.value) {
    return;
  }

  navigate(props.to);
}
</script>

<style scoped>
.ui_navigation_item {
  display: flex;
  flex-direction: column;
  gap: var(--s-2);

  .children {
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    padding: 0;
    padding-inline-start: var(--s-10);
    margin: 0;
    list-style: none;
  }

  .subsection_link {
    display: flex;
    align-items: center;
    gap: var(--s-3);
    padding: var(--s-2) var(--s-5);
    opacity: 0.6;
    border-inline-start: var(--s-1) solid transparent;

    &.current {
      font-weight: 600;
      opacity: 1;
      border-inline-start-color: var(--plt-neutral-border-active);
    }

    @media (hover: hover) {
      &:hover {
        opacity: 1;
      }
    }
  }

  .current_marker {
    flex-shrink: 0;
    margin-inline-start: auto;
  }

  @media (width >= 80rem) {
    .children {
      gap: var(--s-3);
    }

    &:not(.nested) {
      gap: var(--s-5);

      &:not(.active) > .children {
        display: none;
      }
    }

    .subsection_link > span {
      font-size: inherit;
    }

    .current_marker {
      display: none;
    }
  }
}

:deep(.section_link > .content) {
  justify-content: flex-start;
  width: 100%;
  min-width: 0;
}
</style>
