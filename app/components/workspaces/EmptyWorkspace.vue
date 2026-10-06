<template>
  <div class="empty">
    <h1 class="a11y_visible">{{ $t("workspaces.empty_title") }}</h1>
    <p>{{ $t("workspaces.empty_create_info") }}</p>

    <UiButton
      data-action-log="workspace.create.open"
      :is-loading="isRedirecting"
      @click="onCreateClick"
    >
      {{ $t("action.create") }}
    </UiButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
import {
  navigateTo,
  shallowRef,
  useLocaleRoute,
  useUserSession,
} from "#imports";

import PATHS from "~/constants/app/paths.js";

const emit = defineEmits<{
  create: [];
}>();

/**
 * Whether the redirect to the auth page is in flight
 *
 * @description
 * Puts the button into the loading state (loader, native `disabled`, wait
 * cursor) and blocks repeated clicks while the navigation is being resolved —
 * the transition is not instant, so without the flag the button would look
 * unresponsive. The flag is never reset: the page is left right after
 */
const isRedirecting = shallowRef(false);

async function onCreateClick() {
  if (isRedirecting.value) {
    return;
  }

  const { user } = useUserSession();

  if (!user.value) {
    const localeRoute = useLocaleRoute();

    isRedirecting.value = true;

    await navigateTo(
      localeRoute({
        path: PATHS.AUTH,
      }),
    );

    return;
  }

  emit("create");
}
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
