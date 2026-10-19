<template>
  <div class="create_page">
    <UiContainer>
      <div class="creation_layout">
        <CreateWorkspace
          class="form"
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
import { definePageMeta, navigateTo, useLocalePath } from "#imports";

import PATHS from "~/constants/app/paths.js";

import UiContainer from "~/components/ui/Container/UiContainer.vue";
import CreateWorkspace from "~/components/workspaces/CreateWorkspace.vue";

definePageMeta({
  middleware: "create-auth",
});

const localePath = useLocalePath();

async function onCreated() {
  await navigateTo(localePath(PATHS.HOME));
}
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
