<template>
  <ClientOnly>
    <div
      class="wrp"
      v-show="workspaces.length > 0"
    >
      <WorkspacesTabList @select="onSelect" />

      <div class="wrp_2">
        <UiDivider :orientation="'vertical'" />

        <WorkspacesActions @create="onCreate" />
      </div>
    </div>

    <UiContainer>
      <CreateWorkspace
        v-if="createModeEnabled"
        @created="onSelect"
      />

      <ActiveWorkspace v-else-if="activeWorkspace" />

      <EmptyWorkspace
        v-else
        @create="onCreate"
      />
    </UiContainer>
  </ClientOnly>
</template>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import { onMounted, shallowRef } from "vue";

import useWorkspacesStore from "~/stores/workspaces";
import useActiveWorkspaceStore from "~/stores/workspaces/active.ts";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

import ActiveWorkspace from "~/components/workspaces/ActiveWorkspace.vue";
import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";
import EmptyWorkspace from "~/components/workspaces/EmptyWorkspace.vue";

const workspacesStore = useWorkspacesStore();
const { workspaces } = storeToRefs(workspacesStore);
const activeWorkspaceStore = useActiveWorkspaceStore();
const activeWorkspace = useActiveWorkspace();

const createModeEnabled = shallowRef(false);

function onCreate() {
  createModeEnabled.value = true;
  activeWorkspaceStore.setActive(null);
}

function onSelect() {
  createModeEnabled.value = false;
}

onMounted(workspacesStore.fetch);
</script>

<style scoped>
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
