<template>
  <div
    v-show="workspaces.length > 0"
    class="wrp"
  >
    <WorkspacesTabList />
  </div>

  <UiContainer>
    <ActiveWorkspace v-if="activeWorkspace" />

    <CreateWorkspace v-else-if="createModeEnabled" />

    <EmptyWorkspace
      v-else
      @create="onCreate"
    />
  </UiContainer>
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
