<template>
  <div class="create_page">
    <UiContainer>
      <div class="creation_layout">
        <CreateWorkspace
          class="form"
          :initial-type="initialType"
          :preset="creationStore.preset"
          @created="onCreated"
        />
      </div>
    </UiContainer>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { onBeforeUnmount } from "vue";
import { definePageMeta, navigateTo, useLocalePath, useRoute } from "#imports";

import PATHS from "~/constants/app/paths.js";
import { WORKSPACE_TYPES_TUPLE } from "~~/shared/constants/workspaces/types.js";

import useWorkspaceCreationStore from "~/stores/workspaces/creation.js";

import UiContainer from "~/components/ui/Container/UiContainer.vue";
import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";

definePageMeta({
  middleware: "create-auth",
});

const localePath = useLocalePath();
const route = useRoute();
const creationStore = useWorkspaceCreationStore();
const initialType =
  WORKSPACE_TYPES_TUPLE.find((type) => type === route.query["type"]) ?? null;

async function onCreated() {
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
