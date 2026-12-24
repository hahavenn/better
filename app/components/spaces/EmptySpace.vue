<template>
  <div class="empty">
    <h1 class="a11y_visible">{{ t("title") }}</h1>

    <EmptyStateAction
      data-action-log="space.create.open"
      :action-label="t('empty.action')"
      :title="t('empty.title')"
      v-bind="
        user
          ? {}
          : {
              to: authLocation,
            }
      "
      @activate="creationStore.open"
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
import { computed } from "vue";
import { useI18n, useRoute, useRouter, useUserSession } from "#imports";

import useSpaceCreationStore from "~/stores/spaces/creation.js";

import useAuthRedirect from "~/composables/useAuthRedirect.js";

import EmptyStateAction from "~/components/shared/EmptyStateAction/EmptyStateAction.vue";

const creationStore = useSpaceCreationStore();
const { user } = useUserSession();
const { getAuthLocation } = useAuthRedirect();
const route = useRoute();
const router = useRouter();
const authLocation = computed(() =>
  getAuthLocation(
    router.resolve({
      path: route.path,
      query: {
        ...route.query,
        create: "1",
      },
      hash: route.hash,
    }).fullPath,
  ),
);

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
