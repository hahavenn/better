<template>
  <div class="actions_list">
    <UiButton
      style="width: auto;"
      v-if="archiveCount > 0"
      :aria-label="archiveLabel"
      :data-action-log="
        spacesStore.isArchive ? 'space.archive.exit' : 'space.archive.open'
      "
      :icon="{
        icon: spacesStore.isArchive ? 'arrow_back' : 'archive',
      }"
      :no-background="!spacesStore.isArchive"
      :square="spacesStore.isArchive && isMobile"
      :title="archiveLabel"
      @click="spacesStore.toggleArchive()"
    >
      <span v-if="!spacesStore.isArchive">({{ archiveCount }})</span>
      <span v-else-if="!isMobile">{{ archiveLabel }}</span>
    </UiButton>
    <UiButton
      data-action-log="space.create.open"
      style="width: auto;"
      v-if="!spacesStore.isArchive"
      :aria-label="t('create')"
      :data-tutorial-target="SPACE_TUTORIAL_TARGETS.CREATE"
      :icon="{
        icon: 'add',
      }"
      :square="isMobile && archiveCount > 0"
      @click="creationStore.open"
    >
      <span v-if="!isMobile || archiveCount === 0">{{
        $t("action.create")
      }}</span>
    </UiButton>
  </div>
</template>

<i18n
  lang="json"
  src="./SpacesActions.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, useI18n } from "#imports";

import { SPACE_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/_.js";

import useSpaceCreationStore from "~/stores/spaces/creation.js";
import useSpacesStore from "~/stores/spaces/index.js";

import useBreakpoints from "~/composables/useBreakpoints.js";

import UiButton from "~/components/ui/Button/UiButton.vue";

const spacesStore = useSpacesStore();
const { isMobile } = useBreakpoints();
const creationStore = useSpaceCreationStore();
const { t } = useI18n({
  useScope: "local",
});
const archiveCount = computed(() => spacesStore.archivedSpaces.length);
const archiveLabel = computed(() =>
  spacesStore.isArchive
    ? t("exit")
    : t("archive", {
        count: archiveCount.value,
      }),
);
</script>

<style scoped>
.actions_list {
  width: auto;

  padding: var(--s-2) var(--s-4);

  display: flex;
  flex-direction: row;
  align-items: center;
  gap: var(--s-4);
}
</style>
