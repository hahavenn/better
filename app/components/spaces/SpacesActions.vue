<template>
  <div class="actions_list">
    <UiButton
      data-action-log="space.create.open"
      style="width: auto;"
      :aria-label="t('create')"
      :data-tutorial-target="SPACE_TUTORIAL_TARGETS.CREATE"
      :icon="{
        icon: 'add',
      }"
      @click="creationStore.open"
    >
      {{ $t("action.create") }}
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
import { useI18n } from "#imports";

import { SPACE_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/_.js";

import useSpaceCreationStore from "~/stores/spaces/creation.js";

import UiButton from "~/components/ui/Button/UiButton.vue";

const creationStore = useSpaceCreationStore();
const { t } = useI18n({
  useScope: "local",
});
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
