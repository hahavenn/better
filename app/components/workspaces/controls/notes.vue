<template>
  <UiButton
    :aria-label="isMobile ? t('add_note') : undefined"
    :no-background="true"
    :square="isMobile"
    @click="toggleAddNote"
  >
    <UiIcon :icon="'add'" />
    <span v-if="!isMobile">
      {{ t("add_note") }}
    </span>
  </UiButton>
</template>

<i18n lang="json">
{
  "en": {
    "add_note": "Add note"
  },
  "ru": {
    "add_note": "Добавить заметку"
  }
}
</i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import useBreakpoints from "~/composables/useBreakpoints.ts";

import useNotesContentState from "../content/notes/state.js";

import UiButton from "~/components/ui/Button/UiButton.vue";
import UiIcon from "~/components/ui/Icon/UiIcon.vue";

const { t } = useI18n({
  useScope: "local",
});

const { isMobile } = useBreakpoints();

const { isNoteAdding } = useNotesContentState();

/**
 * Toggle the new-note placeholder mode
 */
function toggleAddNote() {
  isNoteAdding.value = !isNoteAdding.value;
}
</script>
