<template>
  <div class="create_page">
    <UiContainer>
      <div class="creation_layout">
        <CreateSpace
          class="form"
          :initial-type="initialType"
          :post-create-pending="createdSpace !== null"
          :preset="creationStore.preset"
          @created="onCreated"
        />

        <component
          :is="postActionComponent"
          v-if="postActionComponent && createdSpace && postAction"
          :data="postAction.data"
          :space-id="createdSpace.id"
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

import type { SpaceBase } from "~~/shared/types/spaces/core.js";

import PATHS from "~/constants/app/paths.js";
import { SPACE_TYPES_TUPLE } from "~~/shared/constants/spaces/types.js";

import useSpaceCreationStore from "~/stores/spaces/creation.js";

import __spaceCreationPostActionComponentMap from "~/components/spaces/creation/_.js";

import CreateSpace from "~/components/spaces/CreateSpace.vue";
import UiContainer from "~/components/ui/Container/UiContainer.vue";

definePageMeta({
  middleware: "create-auth",
});

const localePath = useLocalePath();
const route = useRoute();
const creationStore = useSpaceCreationStore();
const { postAction } = storeToRefs(creationStore);
const createdSpace = shallowRef<Pick<SpaceBase, "id" | "type"> | null>(null);
const initialType =
  SPACE_TYPES_TUPLE.find((type) => type === route.query["type"]) ?? null;
const postActionComponent = computed(() => {
  if (
    !(createdSpace.value && postAction.value) ||
    createdSpace.value.type !== postAction.value.type
  ) {
    return null;
  }

  return __spaceCreationPostActionComponentMap[postAction.value.type];
});

async function onCreated(space: Pick<SpaceBase, "id" | "type">) {
  if (
    creationStore.postAction?.type === space.type &&
    __spaceCreationPostActionComponentMap[space.type]
  ) {
    createdSpace.value = space;
    return;
  }

  await finishCreation();
}

async function onPostActionCompleted(sessionEnded: boolean) {
  if (sessionEnded) {
    creationStore.reset();
    createdSpace.value = null;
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
