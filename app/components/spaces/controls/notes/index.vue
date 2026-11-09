<template>
  <UiButton
    data-action-log="note.create.open"
    :aria-label="isMobile ? t('add_note') : undefined"
    :aria-pressed="isNoteAdding"
    :data-tutorial-target="NOTES_TUTORIAL_TARGETS.ADD_NOTE"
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
      {{ t("add_note") }}
    </span>
  </UiButton>
</template>

<i18n
  lang="json"
  src="./index.locales.json"
></i18n>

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
  useScope: "local",
});

const { isMobile, isDesktop } = useBreakpoints();

const { isNoteAdding } = storeToRefs(useNotesUiStore());

/**
 * Toggle the new-note placeholder mode
 */
function toggleAddNote() {
  isNoteAdding.value = !isNoteAdding.value;
}
</script>
