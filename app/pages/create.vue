<template>
  <div class="create_page">
    <UiContainer>
      <div class="creation_layout">
        <UiLinkButton
          class="back"
          data-action-log="space.create.back"
          :icon="{
            icon: 'arrow_back',
          }"
          :no-background="true"
          :no-border="true"
          :to="localePath(PATHS.HOME)"
        >
          {{ $t("action.back") }}
        </UiLinkButton>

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

import tutorialOffer from "~/utils/spaces/tutorialOffer.js";

import useSpaceCreationStore from "~/stores/spaces/creation.js";

import __spaceCreationPostActionComponentMap from "~/components/spaces/creation/_.js";

import CreateSpace from "~/components/spaces/CreateSpace.vue";
import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";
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

/**
 * Run the registered post-creation action or open the new space.
 *
 * @param space - Newly created space
 * @param discard - Optional cleanup for an unused first-opening handoff
 */
async function onCreated(
  space: Pick<SpaceBase, "id" | "type">,
  discard?: () => void,
) {
  if (
    creationStore.postAction?.type === space.type &&
    __spaceCreationPostActionComponentMap[space.type]
  ) {
    createdSpace.value = space;
    return;
  }

  await finishCreation(space, discard);
}

async function onPostActionCompleted(sessionEnded: boolean) {
  if (sessionEnded) {
    creationStore.reset();
    createdSpace.value = null;
    return;
  }

  if (createdSpace.value) {
    await finishCreation(createdSpace.value);
  }
}

/**
 * Offer the space tutorial and navigate back to the new space.
 *
 * @param space - Target of the tutorial offer
 * @param discard - Cancel the handoff if navigation fails or is interrupted
 */
async function finishCreation(
  space: Pick<SpaceBase, "id" | "type">,
  discard?: () => void,
) {
  tutorialOffer.write({
    spaceId: space.id,
    type: space.type,
  });
  creationStore.reset();
  try {
    const navigationResult = await navigateTo(localePath(PATHS.HOME));
    if (navigationResult === false || navigationResult) {
      discard?.();
      tutorialOffer.clear();
    }
  } catch (error) {
    discard?.();
    tutorialOffer.clear();
    throw error;
  }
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
    gap: var(--s-3);
    justify-content: center;

    align-self: center;

    width: 100%;
    max-width: 320px;

    @media (width < 80rem) {
      justify-content: flex-start;
    }

    .back {
      align-self: flex-start;
      width: auto;
      padding-inline: var(--s-0);

      @media (hover: hover) {
        &:hover {
          background-color: transparent;
        }
      }
    }

    .form {
      flex-grow: 0;
      width: 100%;
    }
  }
}
</style>
