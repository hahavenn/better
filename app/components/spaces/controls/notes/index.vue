<template>
  <UiButton
    data-action-log="note.create.open"
    :aria-label="isMobile ? t('spaces.notes.add_note') : undefined"
    :aria-pressed="isNoteAdding && noteAddingPosition === 'start'"
    :data-tutorial-target="NOTES_TUTORIAL_TARGETS.ADD_NOTE"
    :disabled="isNoteCreating"
    :icon="{
      icon: 'add',
    }"
    :id="ADD_NOTE_CONTROL_ID"
    :no-background="true"
    :no-border="isDesktop"
    :square="isMobile"
    @click="toggleAddNote"
  >
    <span v-if="!isMobile">
      {{ t("spaces.notes.add_note") }}
    </span>
  </UiButton>
</template>

<script
  lang="ts"
  setup
>
import { storeToRefs } from "pinia";
import { useI18n } from "#imports";

import { ADD_NOTE_CONTROL_ID } from "~/constants/spaces/domIds.js";
import { NOTES_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/notes.js";

import useNotesUiStore from "~/stores/spaces/values/notes/ui.ts";

import useBreakpoints from "~/composables/useBreakpoints.ts";

import UiButton from "~/components/ui/Button/UiButton.vue";

const { t } = useI18n({
  useScope: "global",
});

const { isMobile, isDesktop } = useBreakpoints();

const { isNoteAdding, isNoteCreating, noteAddingPosition } = storeToRefs(
  useNotesUiStore(),
);

/**
 * Toggle the new-note placeholder mode
 */
function toggleAddNote() {
  if (isNoteCreating.value) {
    return;
  }
  if (isNoteAdding.value && noteAddingPosition.value === "start") {
    isNoteAdding.value = false;
    return;
  }

  noteAddingPosition.value = "start";
  isNoteAdding.value = true;
}
</script>
