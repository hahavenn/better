<template>
  <AppShell :title="heading">
    <UiContainer class="error_container">
      <div class="error_content">
        <h1>{{ heading }}</h1>

        <p v-if="description">
          {{ description }}
        </p>

        <UiButton
          data-action-log="error.home"
          :is-loading="isNavigatingHome"
          @click="goHome"
        >
          {{ t("go_home") }}
        </UiButton>
      </div>
    </UiContainer>
  </AppShell>
</template>

<i18n
  lang="json"
  src="./error.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, shallowRef } from "vue";
import { clearError, useI18n, useLocalePath } from "#imports";

import type { NuxtError } from "#app";

import PATHS from "~/constants/app/paths";

import AppShell from "~/components/AppShell.vue";
import UiButton from "~/components/ui/Button/UiButton.vue";
import UiContainer from "~/components/ui/Container/UiContainer.vue";

const props = defineProps<{
  error: NuxtError;
}>();

const { t } = useI18n({
  useScope: "local",
});
const localePath = useLocalePath();
const isNavigatingHome = shallowRef(false);

const statusCode = computed(
  () => props.error.statusCode ?? props.error.status ?? 0,
);
const isForbidden = computed(() => statusCode.value === 403);
const isNotFound = computed(() => statusCode.value === 404);
const isServerError = computed(
  () => statusCode.value >= 500 && statusCode.value < 600,
);
const heading = computed(() => {
  if (isForbidden.value) {
    return t("forbidden_title");
  }
  return t(isNotFound.value ? "not_found_title" : "generic_title");
});
const description = computed(() => {
  if (isForbidden.value) {
    return t("forbidden_description");
  }
  return isServerError.value ? t("server_description") : null;
});

/**
 * Clear the global error and return to the localized main page
 */
async function goHome() {
  if (isNavigatingHome.value) {
    return;
  }

  isNavigatingHome.value = true;

  try {
    await clearError({
      redirect: localePath(PATHS.HOME),
    });
  } catch {
    isNavigatingHome.value = false;
  }
}
</script>

<style scoped>
.error_container {
  flex-grow: 1;
  align-items: center;
  justify-content: center;

  .error_content {
    display: flex;
    flex-direction: column;
    gap: var(--s-6);
    align-items: center;

    max-width: 48rem;
    text-align: center;
  }
}
</style>
