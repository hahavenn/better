<template>
  <component
    :is="tutorialComponent"
    v-if="tutorialComponent"
    v-model:steps="typeSteps"
    @advance="onProviderAdvance"
  />

  <UiActionPrompt
    v-model="isOfferOpen"
    :label="t('offer.aria_label')"
    :pending-action="pendingOfferAction"
    @primary="acceptOffer"
    @secondary="declineOffer"
  >
    <strong>{{ t("offer.title") }}</strong>
    <p>{{ t("offer.description") }}</p>

    <template #primary>{{ $t("action.start_tutorial") }}</template>
    <template #secondary>{{ $t("action.not_now") }}</template>
  </UiActionPrompt>

  <UiTutorial
    ref="tutorialRef"
    v-model="isTutorialOpen"
    :steps="steps"
    @close="onClose"
    @complete="onComplete"
    @error="onError"
  />
</template>

<i18n
  lang="json"
  src="./SpaceTutorial.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import {
  computed,
  nextTick,
  shallowRef,
  useI18n,
  useTemplateRef,
  watch,
} from "#imports";

import type { UiActionPromptAction } from "~/components/ui/ActionPrompt/types.js";
import type {
  UiTutorialError,
  UiTutorialStep,
} from "~/components/ui/Tutorial/types.js";

import { SPACE_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/_.js";

import tutorialOffer from "~/utils/spaces/tutorialOffer.js";

import useSpacesStore from "~/stores/spaces/index.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

import useActiveSpace from "~/composables/useActiveSpace.js";
import useToast from "~/composables/useToast.js";

import __spaceTutorialComponentMap from "./_.js";

import UiActionPrompt from "~/components/ui/ActionPrompt/UiActionPrompt.vue";
import UiTutorial from "~/components/ui/Tutorial/UiTutorial.vue";

const { t } = useI18n({
  useScope: "local",
});
const activeSpace = useActiveSpace();
const spacesStore = useSpacesStore();
const { archivedSpaces, unarchivedSpaces, isArchive } =
  storeToRefs(spacesStore);
const userSettingsStore = useUserSettingsStore();
const toast = useToast();

const typeSteps = shallowRef<UiTutorialStep[]>([]);
const isOfferOpen = shallowRef(false);
const pendingOfferAction = shallowRef<UiActionPromptAction | null>(null);
const isTutorialOpen = shallowRef(false);
const tutorialRef =
  useTemplateRef<InstanceType<typeof UiTutorial>>("tutorialRef");

const tutorialComponent = computed(() => {
  const spaceType = activeSpace.value?.type;
  return spaceType ? __spaceTutorialComponentMap[spaceType] : undefined;
});

const commonSteps = computed<UiTutorialStep[]>(() => {
  const result: UiTutorialStep[] = [
    {
      description: t("common_steps.menu.description"),
      id: "space-menu",
      placement: "left",
      target: SPACE_TUTORIAL_TARGETS.MENU,
      title: t("common_steps.menu.title"),
    },
  ];

  const visible = isArchive.value
    ? archivedSpaces.value
    : unarchivedSpaces.value;
  if (visible.length > 1) {
    result.push({
      description: t("common_steps.switcher.description"),
      id: "space-switcher",
      placement: "bottom",
      target: SPACE_TUTORIAL_TARGETS.SWITCHER,
      title: t("common_steps.switcher.title"),
    });
  }

  if (isArchive.value) {
    return result;
  }

  result.push({
    description: t("common_steps.create.description"),
    id: "space-create",
    nextAction: "none",
    optional: true,
    placement: "bottom",
    target: SPACE_TUTORIAL_TARGETS.CREATE,
    title: t("common_steps.create.title"),
  });

  return result;
});

const steps = computed<UiTutorialStep[]>(() => [
  ...typeSteps.value,
  ...commonSteps.value,
]);

function __log(target: string) {
  globalThis.betterActionLogger?.add(target);
}

function __syncOffer() {
  const offer = tutorialOffer.read();
  const space = activeSpace.value;
  if (!offer) {
    isOfferOpen.value = false;
    return;
  }

  if (!(space && userSettingsStore.isLoaded)) {
    return;
  }

  if (
    offer.spaceId !== space.id ||
    offer.type !== space.type ||
    tutorialComponent.value === undefined
  ) {
    tutorialOffer.clear();
    isOfferOpen.value = false;
    return;
  }

  if (
    userSettingsStore.settings.acknowledgedSpaceTutorials.includes(space.type)
  ) {
    tutorialOffer.clear();
    if (pendingOfferAction.value === null) {
      isOfferOpen.value = false;
    }
    return;
  }

  isOfferOpen.value = true;
}

async function __acknowledgeActiveType() {
  const spaceType = activeSpace.value?.type;
  const acknowledgedTypes =
    userSettingsStore.settings.acknowledgedSpaceTutorials;
  if (!spaceType || acknowledgedTypes.includes(spaceType)) {
    return;
  }

  await userSettingsStore.update("acknowledgedSpaceTutorials", [
    ...acknowledgedTypes,
    spaceType,
  ]);
}

async function acceptOffer() {
  if (pendingOfferAction.value !== null) {
    return;
  }

  pendingOfferAction.value = "primary";
  __log("space.tutorial.offer.accept");
  __log("space.tutorial.start");
  tutorialOffer.clear();
  await __acknowledgeActiveType();
  pendingOfferAction.value = null;
  isOfferOpen.value = false;

  await nextTick();
  isTutorialOpen.value = steps.value.length > 0;
}

async function declineOffer() {
  if (pendingOfferAction.value !== null) {
    return;
  }

  pendingOfferAction.value = "secondary";
  __log("space.tutorial.offer.decline");
  tutorialOffer.clear();
  await __acknowledgeActiveType();
  pendingOfferAction.value = null;
  isOfferOpen.value = false;
}

async function startTutorial() {
  if (tutorialComponent.value === undefined || steps.value.length === 0) {
    return;
  }

  tutorialOffer.clear();
  isOfferOpen.value = false;
  isTutorialOpen.value = false;
  await nextTick();
  isTutorialOpen.value = true;
  await __acknowledgeActiveType();
}

function onComplete() {
  __log("space.tutorial.complete");
}

function onClose() {
  __log("space.tutorial.close");
}

function onError(_error: UiTutorialError) {
  toast.show({
    description: t("errors.tutorial_configuration"),
    type: "error",
  });
}

function onProviderAdvance(stepId: UiTutorialStep["id"]) {
  tutorialRef.value?.advanceFrom(stepId);
}

watch(
  [
    () => activeSpace.value?.id,
    () => activeSpace.value?.type,
    () => userSettingsStore.isLoaded,
    () => userSettingsStore.settings.acknowledgedSpaceTutorials,
    tutorialComponent,
  ],
  (current, previous) => {
    if (previous && current[0] !== previous[0]) {
      isTutorialOpen.value = false;
      isOfferOpen.value = false;
    }

    __syncOffer();
  },
  {
    immediate: true,
  },
);

defineExpose({
  startTutorial,
});
</script>
