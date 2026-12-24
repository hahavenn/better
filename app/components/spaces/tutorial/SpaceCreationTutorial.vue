<template>
  <UiButton
    class="start"
    data-action-log="space.creation.tutorial.start"
    :disabled="!canInteract || isSettingsBusy || pendingAction !== null"
    :is-loading="pendingAction === 'manual'"
    :no-background="true"
    :no-border="true"
    :type="'button'"
    @click="startTutorial"
  >
    {{ t("start") }}
  </UiButton>

  <UiActionPrompt
    inline
    v-model="isOfferOpen"
    :label="t('offer.aria_label')"
    :pending-action="pendingOfferAction"
    :primary-disabled="isSettingsBusy || props.pending"
    :secondary-disabled="isSettingsBusy || props.pending"
    @primary="acceptOffer"
    @secondary="declineOffer"
  >
    <strong>{{ t("offer.title") }}</strong>
    <p>{{ t("offer.description") }}</p>

    <template #primary>{{ $t("action.start_tutorial") }}</template>
    <template #secondary>{{ $t("action.not_now") }}</template>
  </UiActionPrompt>

  <UiTutorial
    v-if="isMounted"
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
  src="./SpaceCreationTutorial.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { onBeforeRouteLeave, useI18n, useUserSession } from "#imports";

import type { UiActionPromptAction } from "~/components/ui/ActionPrompt/types.js";
import type { UiTutorialStep } from "~/components/ui/Tutorial/types.js";
import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_CREATION_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/creation.js";

import useRequestsStore from "~/stores/requests.js";
import useUserSettingsStore from "~/stores/userSettings/index.js";

import useToast from "~/composables/useToast.js";

import UiActionPrompt from "~/components/ui/ActionPrompt/UiActionPrompt.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiTutorial from "~/components/ui/Tutorial/UiTutorial.vue";

const props = withDefaults(
  defineProps<{
    /**
     * Type-specific settings instructions. Omit to use the common text.
     */
    settingsHelp?: string | undefined;
    /**
     * Suspend the tutorial while creation or its follow-up is running.
     *
     * @default false
     */
    pending?: boolean;
    /**
     * Selected type. Null keeps the tutorial on the type selection step.
     */
    spaceType: SpaceType | null;
  }>(),
  {
    pending: false,
  },
);

const { t } = useI18n({
  useScope: "local",
});
const { loggedIn, user } = useUserSession();
const requestsStore = useRequestsStore();
const userSettingsStore = useUserSettingsStore();
const toast = useToast();
const tutorialRef =
  useTemplateRef<InstanceType<typeof UiTutorial>>("tutorialRef");

const isMounted = shallowRef(false);
const isOfferOpen = shallowRef(false);
const isOfferHandled = shallowRef(false);
const isTutorialOpen = shallowRef(false);
const pendingAction = shallowRef<UiActionPromptAction | "manual" | null>(null);
const pendingOfferAction = computed(() =>
  pendingAction.value === "manual" ? null : pendingAction.value,
);
const userId = computed(() => (loggedIn.value ? user.value?.id : undefined));
const canInteract = computed(
  () =>
    isMounted.value &&
    Boolean(userId.value) &&
    !requestsStore.isBlocked &&
    !props.pending,
);
const isSettingsBusy = computed(
  () => userSettingsStore.isLoading || userSettingsStore.isSaving,
);

const steps = computed<UiTutorialStep[]>(() => [
  {
    description: t("steps.intro.description"),
    id: SPACE_CREATION_TUTORIAL_TARGETS.INTRO,
    nextAction: "none",
    placement: "bottom",
    target: SPACE_CREATION_TUTORIAL_TARGETS.INTRO,
    title: t("steps.intro.title"),
  },
  {
    description: t("steps.details.description"),
    id: SPACE_CREATION_TUTORIAL_TARGETS.DETAILS,
    nextAction: "none",
    placement: "bottom",
    target: SPACE_CREATION_TUTORIAL_TARGETS.DETAILS,
    title: t("steps.details.title"),
  },
  {
    description: t("steps.base_settings.description"),
    id: SPACE_CREATION_TUTORIAL_TARGETS.BASE_SETTINGS,
    nextAction: "none",
    placement: "bottom",
    target: SPACE_CREATION_TUTORIAL_TARGETS.BASE_SETTINGS,
    title: t("steps.base_settings.title"),
  },
  {
    description: t("steps.type.description"),
    id: SPACE_CREATION_TUTORIAL_TARGETS.TYPE,
    nextAction: "none",
    nextDisabled: props.spaceType === null,
    placement: "top",
    target: SPACE_CREATION_TUTORIAL_TARGETS.TYPE,
    title: t("steps.type.title"),
  },
  {
    description: props.settingsHelp ?? t("steps.settings.description"),
    id: SPACE_CREATION_TUTORIAL_TARGETS.SETTINGS,
    nextAction: "none",
    optional: true,
    placement: "top",
    target: SPACE_CREATION_TUTORIAL_TARGETS.SETTINGS,
    title: t("steps.settings.title"),
  },
  {
    description: t("steps.create.description"),
    id: SPACE_CREATION_TUTORIAL_TARGETS.CREATE,
    nextAction: "none",
    placement: "top",
    target: SPACE_CREATION_TUTORIAL_TARGETS.CREATE,
    title: t("steps.create.title"),
  },
]);

let generation = 0;

function __log(target: string) {
  globalThis.betterActionLogger?.add(target);
}

/**
 * End the current run and invalidate its pending acknowledgement.
 *
 * @description
 * The settings store owns persistence. This component owns only the offer and
 * tutorial lifetime; late request completion must not reopen either one.
 */
function __stop() {
  generation += 1;
  pendingAction.value = null;
  isOfferHandled.value = true;
  isOfferOpen.value = false;
  isTutorialOpen.value = false;
}

function __isCurrent(version: number, ownerId: string) {
  return (
    generation === version && canInteract.value && userId.value === ownerId
  );
}

function __syncOffer() {
  if (
    !(canInteract.value && userSettingsStore.isLoaded) ||
    isOfferHandled.value ||
    isTutorialOpen.value
  ) {
    isOfferOpen.value = false;
    return;
  }

  isOfferOpen.value =
    pendingOfferAction.value !== null ||
    !userSettingsStore.settings.acknowledgedSpaceCreationTutorial;
}

async function __handleAction(action: UiActionPromptAction | "manual") {
  const ownerId = userId.value;
  if (
    !(ownerId && canInteract.value) ||
    isSettingsBusy.value ||
    pendingAction.value !== null
  ) {
    return;
  }

  const version = ++generation;
  pendingAction.value = action;

  if (action !== "manual") {
    __log(
      action === "primary"
        ? "space.creation.tutorial.offer.accept"
        : "space.creation.tutorial.offer.decline",
    );
  }

  try {
    if (!userSettingsStore.isLoaded) {
      const loaded = await userSettingsStore.fetchSettings();
      if (!(loaded && __isCurrent(version, ownerId))) {
        return;
      }
    }

    if (!userSettingsStore.settings.acknowledgedSpaceCreationTutorial) {
      const saved = await userSettingsStore.update(
        "acknowledgedSpaceCreationTutorial",
        true,
      );
      if (!(saved && __isCurrent(version, ownerId))) {
        return;
      }
    }

    if (!__isCurrent(version, ownerId)) {
      return;
    }

    isOfferHandled.value = true;
    isOfferOpen.value = false;
    if (action === "secondary") {
      return;
    }

    isTutorialOpen.value = false;
    await nextTick();
    if (!__isCurrent(version, ownerId)) {
      return;
    }

    if (action === "primary") {
      __log("space.creation.tutorial.start");
    }
    isTutorialOpen.value = true;
  } finally {
    if (__isCurrent(version, ownerId)) {
      pendingAction.value = null;
    }
  }
}

function acceptOffer() {
  return __handleAction("primary");
}

function declineOffer() {
  return __handleAction("secondary");
}

function startTutorial() {
  return __handleAction("manual");
}

function onComplete() {
  __log("space.creation.tutorial.complete");
}

function onClose() {
  __log("space.creation.tutorial.close");
}

function onError() {
  toast.show({
    description: t("errors.tutorial_configuration"),
    type: "error",
  });
}

watch(
  [
    canInteract,
    () => userSettingsStore.isLoaded,
    () => userSettingsStore.settings.acknowledgedSpaceCreationTutorial,
    pendingAction,
    isOfferHandled,
    isTutorialOpen,
  ],
  __syncOffer,
  {
    immediate: true,
  },
);

watch(userId, __stop, {
  flush: "sync",
});

watch(
  () => requestsStore.isBlocked,
  (blocked) => {
    if (blocked) {
      __stop();
    }
  },
  {
    flush: "sync",
  },
);

watch(
  () => userSettingsStore.isLoaded,
  (loaded, previous) => {
    if (!loaded && previous) {
      __stop();
    }
  },
  {
    flush: "sync",
  },
);

watch(
  () => props.pending,
  (pending) => {
    if (pending) {
      __stop();
    }
  },
  {
    flush: "sync",
  },
);

watch(
  () => props.spaceType,
  (spaceType) => {
    if (spaceType !== null && isTutorialOpen.value) {
      tutorialRef.value?.advanceFrom(SPACE_CREATION_TUTORIAL_TARGETS.TYPE);
    }
  },
  {
    flush: "post",
  },
);

onMounted(() => {
  isMounted.value = true;
});

onBeforeRouteLeave(__stop);

onBeforeUnmount(() => {
  isMounted.value = false;
  __stop();
});
</script>

<style scoped>
.start {
  align-self: center;
  width: auto;
}
</style>
