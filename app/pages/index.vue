<template>
  <div class="wrp_page">
    <ClientOnly>
      <div
        class="wrp fullscreen-mode-bound"
        v-show="activeSpace !== null"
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
      <CreateSpace
        v-if="user && creationStore.isOpen"
        :initial-type="
          creationStore.preset?.type ?? creationStore.postAction?.type ?? null
        "
        :post-action="creationStore.postAction"
        :preset="creationStore.preset"
        @close="creationStore.reset"
      />
    </ClientOnly>
  </div>
</template>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { useElementSize, useRouter, useUserSession } from "#imports";

import useSelectionStore from "~/stores/selection/index.js";
import useSpacesStore from "~/stores/spaces";
import useSpaceCreationStore from "~/stores/spaces/creation.js";

import useActiveSpace from "~/composables/useActiveSpace";
import useBreakpoints from "~/composables/useBreakpoints.ts";

import ActiveSpace from "~/components/spaces/ActiveSpace.vue";
import CreateSpace from "~/components/spaces/CreateSpace.vue";
import EmptySpace from "~/components/spaces/EmptySpace.vue";
import SpacesTabList from "~/components/spaces/SpacesTabList.vue";

const spacesStore = useSpacesStore();
const creationStore = useSpaceCreationStore();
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
onBeforeUnmount(creationStore.reset);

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

const isListReady = shallowRef(false);
watch(
  () => spacesStore.isArchive,
  () => {
    if (isListReady.value && activeSpace.value) {
      tabListRef.value?.focusActive();
    }
  },
  {
    flush: "post",
  },
);

const router = useRouter();
const pagePath = router.currentRoute.value.path;
const requestedSpaceId = computed(() => {
  const value = router.currentRoute.value.query["space"];

  // Missing keeps the current selection. Repeated or empty keys are invalid.
  return typeof value === "string" || value === undefined ? value : null;
});

// Resolve incoming links against the loaded list. Local tab changes only
// replace the current history entry, including after creation or deletion.
watch(
  [
    isListReady,
    requestedSpaceId,
    () => activeSpace.value?.id,
  ],
  async ([ready, requestedId], [wasReady, previousId]) => {
    const { path, query, hash } = router.currentRoute.value;
    if (!(ready && user.value) || path !== pagePath) {
      return;
    }

    if (
      wasReady &&
      requestedId !== previousId &&
      requestedId !== activeSpace.value?.id
    ) {
      spacesStore.selectAvailableSpace(requestedId);
    }

    const id = activeSpace.value?.id;
    if (query["space"] !== id) {
      await router.replace({
        path,
        query: {
          ...query,
          space: id,
        },
        hash,
      });
    }
  },
);

onMounted(async () => {
  // Unauthenticated visitors have no spaces to load: the request would
  // return 401 and only produce an error toast. The list is fetched when the
  // user logs in and the page is mounted again
  if (!user.value) {
    return;
  }

  // Consume the return location once after a guest signs in.
  const { query, hash } = router.currentRoute.value;
  if (query["create"] === "1") {
    await router.replace({
      path: pagePath,
      query: {
        ...query,
        create: undefined,
      },
      hash,
    });
    if (router.currentRoute.value.path !== pagePath || !user.value) {
      return;
    }
    creationStore.open();
  }

  const preferredSpaceId = requestedSpaceId.value;
  const result = await spacesStore.fetch(undefined, {
    preferredSpaceId:
      preferredSpaceId === undefined && spacesStore.isArchive
        ? null
        : preferredSpaceId,
    onError: {
      messageKey: "errors.load_failed",
      type: "error",
    },
  });
  if (!result.ok || router.currentRoute.value.path !== pagePath) {
    return;
  }

  if (requestedSpaceId.value !== preferredSpaceId) {
    spacesStore.selectAvailableSpace(requestedSpaceId.value);
  }
  isListReady.value = true;
});
</script>

<style scoped>
/*
  Keep the page flex layout around the client-only space content.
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
