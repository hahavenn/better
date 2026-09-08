<template>
  <ClientOnly>
    <div
      class="wrp"
      v-show="workspaces.length > 0"
    >
      <WorkspacesTabList />

      <UiDivider :orientation="'vertical'" />

      <WorkspacesActions />
    </div>

    <UiContainer>
      <ActiveWorkspace v-if="activeWorkspace" />

      <CreateWorkspace v-else-if="createModeEnabled" />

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

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

import ActiveWorkspace from "~/components/workspaces/ActiveWorkspace.vue";
import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";
import EmptyWorkspace from "~/components/workspaces/EmptyWorkspace.vue";

const workspacesStore = useWorkspacesStore();
const { workspaces } = storeToRefs(workspacesStore);
const activeWorkspace = useActiveWorkspace();

const createModeEnabled = shallowRef(false);

function onCreate() {
  createModeEnabled.value = true;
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
}
</style>
