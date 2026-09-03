<template>
  <div class="empty">
    <p role="status">{{ $t('workspaces.empty_create_info') }}</p>

    <UiButton @click="onCreateClick">
      {{ $t("action.create") }}
    </UiButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { navigateTo, useLocaleRoute, useUserSession } from "#imports";

import PATHS from "~/constants/app/paths.js";

const emit = defineEmits<{
  create: [];
}>();

async function onCreateClick() {
  const { user } = useUserSession();

  if (!user.value) {
    const localeRoute = useLocaleRoute();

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
