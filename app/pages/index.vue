<template>
  <div class="wrp_page">
    <ClientOnly>
      <div
        class="wrp fullscreen-mode-bound"
        v-show="workspaces.length > 0"
        ref="wrpRef"
      >
        <WorkspacesTabList
          ref="tabListRef"
          :mobile-max-width="tabListMaxWidth"
          @select="onSelect"
        />

        <div
          class="wrp_2"
          ref="wrp2Ref"
        >
          <UiDivider :orientation="'vertical'" />

          <WorkspacesActions @create="onCreate" />
        </div>
      </div>

      <UiContainer>
        <CreateWorkspace
          v-if="createModeEnabled"
          ref="createWorkspaceRef"
          @created="onSelect"
        />

        <ActiveWorkspace v-else-if="activeWorkspace" />

        <EmptyWorkspace
          v-else
          @create="onCreate"
        />
      </UiContainer>
    </ClientOnly>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import { computed, nextTick, onMounted, shallowRef, useTemplateRef } from "vue";
import { useElementSize, useUserSession } from "#imports";

import useWorkspacesStore from "~/stores/workspaces";
import useActiveWorkspaceStore from "~/stores/workspaces/active.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";
import useBreakpoints from "~/composables/useBreakpoints.ts";

import ActiveWorkspace from "~/components/workspaces/ActiveWorkspace.vue";
import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";
import EmptyWorkspace from "~/components/workspaces/EmptyWorkspace.vue";
import WorkspacesTabList from "~/components/workspaces/WorkspacesTabList.vue";

const workspacesStore = useWorkspacesStore();
const { workspaces } = storeToRefs(workspacesStore);
const activeWorkspaceStore = useActiveWorkspaceStore();
const activeWorkspace = useActiveWorkspace();
const { isMobile } = useBreakpoints();
const { user } = useUserSession();

const createModeEnabled = shallowRef(false);
const createWorkspaceRef =
  useTemplateRef<InstanceType<typeof CreateWorkspace>>("createWorkspaceRef");
const tabListRef =
  useTemplateRef<InstanceType<typeof WorkspacesTabList>>("tabListRef");

const wrpRef = useTemplateRef<HTMLElement>("wrpRef");
const wrp2Ref = useTemplateRef<HTMLElement>("wrp2Ref");
const { width: wrpWidth } = useElementSize(wrpRef);
const { width: wrp2Width } = useElementSize(wrp2Ref);
/**
 * Remaining width (px) of the header row available for WorkspacesTabList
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

async function onCreate() {
  createModeEnabled.value = true;
  activeWorkspaceStore.setActive(null);
  await nextTick();
  createWorkspaceRef.value?.focusHeading();
}

async function onSelect() {
  createModeEnabled.value = false;
  await nextTick();
  tabListRef.value?.focusActive();
}

onMounted(() => {
  // Unauthenticated visitors have no workspaces to load: the request would
  // return 401 and only produce an error toast. The list is fetched when the
  // user logs in and the page is mounted again
  if (!user.value) {
    return;
  }

  workspacesStore.fetch(undefined, {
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
