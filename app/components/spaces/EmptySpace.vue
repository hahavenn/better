<template>
  <div class="empty">
    <h1 class="a11y_visible">{{ t("title") }}</h1>

    <EmptyStateAction
      data-action-log="space.create.open"
      :action-label="t('empty.action')"
      :title="t('empty.title')"
      :to="$localePath(PATHS.CREATE)"
    />
  </div>
</template>

<i18n
  lang="json"
  src="./EmptySpace.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import PATHS from "~/constants/app/paths.js";

import EmptyStateAction from "~/components/shared/EmptyStateAction/EmptyStateAction.vue";

const { t } = useI18n({
  useScope: "local",
});
</script>

<style scoped>
.empty {
  display: flex;
  flex-grow: 1;
  flex-direction: column;

  align-items: center;
  align-self: center;
  justify-content: center;

  width: 100%;
  max-width: var(--s-18);
}
</style>
