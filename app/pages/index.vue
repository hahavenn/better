<template>
  <div v-if="workspacesStore.workspaces.length > 0">not empty</div>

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

import useWorkspacesStore from "~/stores/workspaces.ts";

import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";
import EmptyWorkspace from "~/components/workspaces/EmptyWorkspace.vue";

const workspacesStore = useWorkspacesStore();

const createModeEnabled = shallowRef(false);

onMounted(async () => {
  const r = await workspacesStore.fetch();
  if (!r.ok) {
    console.error(r.error);
  }
});
</script>
