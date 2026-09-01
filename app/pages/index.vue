<template>
  <div v-if="workspacesStore.workspaces.length > 0">not empty</div>
  <div
    class="empty"
    v-else
  >
    <p role="status">{{ $t('workspaces.empty') }}</p>

    <UiButton>
      {{ $t("action.create") }}
    </UiButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { onMounted } from "#imports";

import useWorkspacesStore from "~/stores/workspaces.ts";

const workspacesStore = useWorkspacesStore();

onMounted(async () => {
  const r = await workspacesStore.fetch();
  if (!r.ok) {
    console.error(r.error);
  }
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
