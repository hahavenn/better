<template>
  <slot v-if="false" />
</template>

<i18n
  lang="json"
  src="./index.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, inject, onUnmounted, watch } from "vue";
import { useI18n } from "#imports";

import type { UiTutorialStep } from "~/components/ui/Tutorial/types.js";

import targets from "~/constants/spaces/tutorialTargets/passwords.js";

import usePasswordsUiStore from "~/stores/spaces/values/passwords/ui.js";

import useBreakpoints from "~/composables/useBreakpoints.js";

import { SpaceTutorialEventChannelKey } from "../provideInject.js";

const { t } = useI18n({
  useScope: "local",
});

const { isMobile } = useBreakpoints();
const ui = usePasswordsUiStore();

/**
 * Localized steps consumed by the parent tutorial for the current vault.
 */
const model = defineModel<UiTutorialStep[]>("steps", {
  required: true,
});

const emit = defineEmits<{
  advance: [
    id: string,
  ];
}>();

const off = inject(SpaceTutorialEventChannelKey, null)?.subscribe((event) => {
  if (event === "passwords.created") {
    emit("advance", "passwords-save");
  }
});

onUnmounted(() => off?.());

const steps = computed<UiTutorialStep[]>(() => [
  {
    id: "passwords-add",
    target: targets.ADD,
    title: t("new"),
    description: t(isMobile.value ? "mobileStart" : "start"),
    placement: "bottom",
    optional: true,
    advanceOnTargetClick: true,
  },
  {
    id: "passwords-editor",
    target: targets.EDITOR,
    title: t(isMobile.value ? "mobileFill" : "fill"),
    description: t("edit"),
    placement: "bottom",
    optional: true,
    nextAction: "none",
  },
  {
    id: "passwords-save",
    target: targets.SAVE,
    title: t("save"),
    description: t(isMobile.value ? "mobileCommit" : "commit"),
    placement: "bottom",
    optional: true,
    nextAction: "activate-and-wait",
  },
  {
    id: "passwords-row",
    target: targets.ROW,
    title: t("read"),
    description: t(isMobile.value ? "mobileCopy" : "copy"),
    placement: "top",
    optional: true,
    nextAction: "none",
  },
  ...(ui.summary?.mode === "server"
    ? []
    : [
        {
          id: "passwords-lock",
          target: targets.LOCK,
          title: t("lock"),
          description: t("close"),
          optional: true,
          placement: "bottom" as const,
          nextAction: "none" as const,
        },
      ]),
]);

watch(
  steps,
  (value) => {
    model.value = value;
  },
  {
    immediate: true,
  },
);
</script>
