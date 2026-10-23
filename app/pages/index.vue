<template>
  <div class="wrp_page">
    <ClientOnly>
      <div
        class="wrp fullscreen-mode-bound"
        v-show="spaces.length > 0"
        ref="wrpRef"
      >
        <SpacesTabList
          ref="tabListRef"
          :mobile-max-width="tabListMaxWidth"
          @select="onSelect"
        />

        <div
          class="wrp_2"
          ref="wrp2Ref"
        >
          <UiDivider :orientation="'vertical'" />

          <SpacesActions />
        </div>
      </div>

      <UiContainer>
        <ActiveSpace v-if="activeSpace" />

        <EmptySpace v-else />
      </UiContainer>
    </ClientOnly>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  useTemplateRef,
  watch,
} from "vue";
import { useElementSize, useUserSession } from "#imports";

import useSelectionStore from "~/stores/selection/index.js";
import useSpacesStore from "~/stores/spaces";

import useActiveSpace from "~/composables/useActiveSpace";
import useBreakpoints from "~/composables/useBreakpoints.ts";

import ActiveSpace from "~/components/spaces/ActiveSpace.vue";
import EmptySpace from "~/components/spaces/EmptySpace.vue";
import SpacesTabList from "~/components/spaces/SpacesTabList.vue";

const spacesStore = useSpacesStore();
const { spaces } = storeToRefs(spacesStore);
const selectionStore = useSelectionStore();
const activeSpace = useActiveSpace();
const { isMobile } = useBreakpoints();
const { user } = useUserSession();

watch(
  () => activeSpace.value?.id,
  (spaceId, previousSpaceId) => {
    if (spaceId === previousSpaceId) {
      return;
    }

    selectionStore.reset();
  },
);

onBeforeUnmount(selectionStore.reset);

const tabListRef =
  useTemplateRef<InstanceType<typeof SpacesTabList>>("tabListRef");

const wrpRef = useTemplateRef<HTMLElement>("wrpRef");
const wrp2Ref = useTemplateRef<HTMLElement>("wrp2Ref");
const { width: wrpWidth } = useElementSize(wrpRef);
const { width: wrp2Width } = useElementSize(wrp2Ref);
/**
 * Remaining width (px) of the header row available for SpacesTabList
 *
 * @description
 * Computed only on mobile: the width of `.wrp_2` (divider + actions) plus
 * the parent flex `gap` is subtracted from the row width. `undefined` on
 * other breakpoints (the tablist keeps its default max-width)
 */
const tabListMaxWidth = computed<number | undefined>(() => {
  // If not client - return undefined, doesn't calc computed for avoiding errors
  if (!import.meta.client) {
    return;
  }

  if (!isMobile.value) {
    return;
  }

  const wrp = wrpRef.value;
  if (wrp === null) {
    return;
  }

  const gap =
    Number.parseFloat(globalThis.getComputedStyle(wrp).columnGap) || 0;

  return wrpWidth.value - wrp2Width.value - gap;
});

async function onSelect() {
  await nextTick();
  tabListRef.value?.focusActive();
}

onMounted(() => {
  // Unauthenticated visitors have no spaces to load: the request would
  // return 401 and only produce an error toast. The list is fetched when the
  // user logs in and the page is mounted again
  if (!user.value) {
    return;
  }

  spacesStore.fetch(undefined, {
    onError: {
      messageKey: "errors.load_failed",
      type: "error",
    },
  });
});
</script>

<style scoped>
/*
  Single page root: `<Transition>` (page transition) can only animate a single
  element, while `<ClientOnly>` renders a fragment — so it lives inside
*/
.wrp_page {
  display: flex;
  flex-direction: column;
  flex-grow: 1;

  width: 100%;
}

.wrp {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: var(--s-2);

  margin-bottom: var(--s-6);

  max-width: 100%;

  .wrp_2 {
    display: flex;
    flex-direction: row;
    align-items: center;

    gap: var(--s-2);
  }
}
</style>
