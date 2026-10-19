<template>
  <div class="create_page">
    <UiContainer>
      <div class="creation_layout">
        <CreateWorkspace
          class="form"
          :initial-type="initialType"
          :post-create-pending="createdWorkspace !== null"
          :preset="creationStore.preset"
          @created="onCreated"
        />

        <component
          :is="postActionComponent"
          v-if="postActionComponent && createdWorkspace && postAction"
          :data="postAction.data"
          :workspace-id="createdWorkspace.id"
          @completed="onPostActionCompleted"
        />
      </div>
    </UiContainer>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import { computed, onBeforeUnmount, shallowRef } from "vue";
import { definePageMeta, navigateTo, useLocalePath, useRoute } from "#imports";

import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

import PATHS from "~/constants/app/paths.js";
import { WORKSPACE_TYPES_TUPLE } from "~~/shared/constants/workspaces/types.js";

import useWorkspaceCreationStore from "~/stores/workspaces/creation.js";

import __workspaceCreationPostActionComponentMap from "~/components/workspaces/creation/_.js";

import UiContainer from "~/components/ui/Container/UiContainer.vue";
import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";

definePageMeta({
  middleware: "create-auth",
});

const localePath = useLocalePath();
const route = useRoute();
const creationStore = useWorkspaceCreationStore();
const { postAction } = storeToRefs(creationStore);
const createdWorkspace = shallowRef<Pick<WorkspaceBase, "id" | "type"> | null>(
  null,
);
const initialType =
  WORKSPACE_TYPES_TUPLE.find((type) => type === route.query["type"]) ?? null;
const postActionComponent = computed(() => {
  if (
    !(createdWorkspace.value && postAction.value) ||
    createdWorkspace.value.type !== postAction.value.type
  ) {
    return null;
  }

  return __workspaceCreationPostActionComponentMap[postAction.value.type];
});

async function onCreated(workspace: Pick<WorkspaceBase, "id" | "type">) {
  if (
    creationStore.postAction?.type === workspace.type &&
    __workspaceCreationPostActionComponentMap[workspace.type]
  ) {
    createdWorkspace.value = workspace;
    return;
  }

  await finishCreation();
}

async function onPostActionCompleted(sessionEnded: boolean) {
  if (sessionEnded) {
    creationStore.reset();
    createdWorkspace.value = null;
    return;
  }

  await finishCreation();
}

async function finishCreation() {
  creationStore.reset();
  await navigateTo(localePath(PATHS.HOME));
}

onBeforeUnmount(() => {
  creationStore.reset();
});
</script>

<style scoped>
.create_page {
  display: flex;
  flex-direction: column;
  flex-grow: 1;

  width: 100%;

  .creation_layout {
    display: flex;
    flex-direction: column;
    flex-grow: 1;

    align-self: center;

    width: 100%;
    max-width: 320px;

    .form {
      width: 100%;
    }
  }
}
</style>
