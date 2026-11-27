<template>
  <div class="actions_list">
    <UiLinkButton
      data-action-log="space.create.open"
      style="width: auto;"
      :aria-label="t('create')"
      :data-tutorial-target="SPACE_TUTORIAL_TARGETS.CREATE"
      :icon="{
        icon: 'add',
      }"
      :to="$localePath(PATHS.CREATE)"
    >
      {{ $t("action.create") }}
    </UiLinkButton>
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

import PATHS from "~/constants/app/paths.js";
import { SPACE_TUTORIAL_TARGETS } from "~/constants/spaces/tutorialTargets/_.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";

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
