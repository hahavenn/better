<template>
  <ActiveWorkspace v-if="activeWorkspace" />

  <CreateWorkspace v-else-if="createModeEnabled" />

  <EmptyWorkspace
    v-else
    @create="() => {createModeEnabled = true}"
  />
</template>

<script
  lang="ts"
  setup
>
import { onMounted, shallowRef } from "vue";

import useWorkspacesStore from "~/stores/workspaces";

import useActiveWorkspace from "~/composables/useActiveWorkspace.ts";

import ActiveWorkspace from "~/components/workspaces/ActiveWorkspace.vue";
import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";
import EmptyWorkspace from "~/components/workspaces/EmptyWorkspace.vue";

const workspacesStore = useWorkspacesStore();
const activeWorkspace = useActiveWorkspace();

const createModeEnabled = shallowRef(false);

onMounted(workspacesStore.fetch);
</script>
