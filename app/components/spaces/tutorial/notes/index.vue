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
import {
  computed,
  inject,
  onUnmounted,
  useI18n,
  useMediaQuery,
  watch,
} from "#imports";

import type { UiTutorialStep } from "~/components/ui/Tutorial/types.js";

import { NOTES_TUTORIAL_EVENTS } from "~/constants/spaces/tutorialEvents/notes.js";
import { NOTES_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/notes.js";

import { SpaceTutorialEventChannelKey } from "../provideInject.js";

const CREATE_NOTE_STEP_ID = "notes-create-note";

const emit = defineEmits<{
  advance: [
    stepId: UiTutorialStep["id"],
  ];
}>();

const stepsModel = defineModel<UiTutorialStep[]>("steps", {
  required: true,
});

const { t } = useI18n({
  useScope: "local",
});
const hasHover = useMediaQuery("(hover: hover)");
const tutorialEventChannel = inject(SpaceTutorialEventChannelKey, null);
const unsubscribeTutorialEvents = tutorialEventChannel?.subscribe((event) => {
  if (event === NOTES_TUTORIAL_EVENTS.NOTE_CREATED) {
    emit("advance", CREATE_NOTE_STEP_ID);
  }
});

const steps = computed<UiTutorialStep[]>(() => [
  {
    advanceOnTargetClick: true,
    description: t("steps.add_note.description"),
    id: "notes-add-note",
    placement: "bottom",
    target: NOTES_TUTORIAL_TARGETS.ADD_NOTE,
    title: t("steps.add_note.title"),
  },
  {
    closeOnTargetBlur: true,
    description: t("steps.create_note.description"),
    id: CREATE_NOTE_STEP_ID,
    nextAction: "activate-and-wait",
    optional: true,
    placement: "right",
    target: NOTES_TUTORIAL_TARGETS.CREATE_NOTE_FORM,
    title: t("steps.create_note.title"),
  },
  {
    advanceOnTargetClick: true,
    description: t("steps.note_menu.description"),
    id: "notes-note-menu",
    optional: true,
    placement: "left",
    target: NOTES_TUTORIAL_TARGETS.NOTE_MENU,
    title: t("steps.note_menu.title"),
  },
  {
    advanceOnTargetClick: true,
    description: t("steps.add_item.description"),
    id: "notes-add-item",
    optional: true,
    placement: "left",
    target: NOTES_TUTORIAL_TARGETS.ADD_ITEM,
    title: t("steps.add_item.title"),
  },
  {
    closeOnTargetBlur: true,
    description: t("steps.create_item.description"),
    id: "notes-create-item",
    optional: true,
    placement: "right",
    target: NOTES_TUTORIAL_TARGETS.CREATE_ITEM_FORM,
    title: t("steps.create_item.title"),
  },
  {
    description: t("steps.attach_files.description"),
    id: "notes-attach-files",
    nextAction: "none",
    optional: true,
    placement: "right",
    target: NOTES_TUTORIAL_TARGETS.ATTACH_FILES,
    title: t("steps.attach_files.title"),
  },
  {
    description: t(
      hasHover.value
        ? "steps.item_actions.description_hover"
        : "steps.item_actions.description_touch",
    ),
    id: "notes-item-actions",
    optional: true,
    placement: "right",
    target: NOTES_TUTORIAL_TARGETS.ITEM_ROW,
    title: t("steps.item_actions.title"),
  },
  {
    advanceOnTargetClick: true,
    description: t("steps.item_menu.description"),
    id: "notes-item-menu",
    nextAction: "close",
    optional: true,
    placement: "left",
    target: NOTES_TUTORIAL_TARGETS.ITEM_MENU,
    title: t("steps.item_menu.title"),
  },
]);

watch(
  steps,
  (value) => {
    stepsModel.value = value;
  },
  {
    immediate: true,
  },
);

onUnmounted(() => {
  unsubscribeTutorialEvents?.();
});
</script>
