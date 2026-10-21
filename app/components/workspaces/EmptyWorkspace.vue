<template>
  <div class="empty">
    <h1 class="a11y_visible">{{ t("title") }}</h1>
    <p>{{ t("create_info") }}</p>

    <UiLinkButton
      data-action-log="workspace.create.open"
      :to="$localePath(PATHS.CREATE)"
    >
      {{ $t("action.create") }}
    </UiLinkButton>
  </div>
</template>

<i18n
  lang="json"
  src="./EmptyWorkspace.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { useI18n } from "#imports";

import PATHS from "~/constants/app/paths.js";

import UiLinkButton from "~/components/ui/Button/UiLinkButton.vue";

const { t } = useI18n({
  useScope: "local",
});
</script>

<style scoped>
.empty {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: var(--s-7);

  align-items: center;
  align-self: center;
  justify-content: center;

  max-width: 320px;

  p {
    text-align: center;
  }
}
</style>
