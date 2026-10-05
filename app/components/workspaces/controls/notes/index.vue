<template>
  <UiButton
    :aria-label="isMobile ? t('add_note') : undefined"
    :icon="{ icon: 'add' }"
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
import { useI18n } from "#imports";

import useBreakpoints from "~/composables/useBreakpoints.ts";

import useNotesContentState from "../../content/notes/state.js";

import UiButton from "~/components/ui/Button/UiButton.vue";

const { t } = useI18n({
  useScope: "local",
});

const { isMobile, isDesktop } = useBreakpoints();

const { isNoteAdding } = useNotesContentState();

/**
 * Toggle the new-note placeholder mode
 */
function toggleAddNote() {
  isNoteAdding.value = !isNoteAdding.value;
}
</script>
