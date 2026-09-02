<template>
  <div v-if="workspacesStore.workspaces.length > 0">not empty</div>

  <form
    class="creation"
    v-else-if="createModeEnabled"
  >
    <h1>
      {{ $t("workspaces.creation_title") }}
    </h1>

    <UiInput
      v-model="workspaceNameModel"
      :label="$t('workspaces.name')"
      :label-visible="true"
      :placeholder="$t('workspaces.name_example')"
      :required="true"
    />

    <UiInput
      v-model="workspaceDescriptionModel"
      :label="$t('workspaces.description')"
      :label-visible="true"
      :placeholder="$t('workspaces.description_example')"
      :required="true"
    />

    <UiCheckbox
      v-model="workspaceProgressBarModel"
      :label="$t('workspaces.progress_bar')"
    />
  </form>

  <div
    class="empty"
    v-else
  >
    <p role="status">{{ $t('workspaces.empty_create_info') }}</p>

    <UiButton @click="() => { createModeEnabled = true }">
      {{ $t("action.create") }}
    </UiButton>
  </div>
</template>

<script
  lang="ts"
  setup
>
import { onMounted, shallowRef } from "#imports";

import useWorkspacesStore from "~/stores/workspaces.ts";

const workspacesStore = useWorkspacesStore();

const createModeEnabled = shallowRef(true);

const workspaceNameModel = shallowRef("");
const workspaceDescriptionModel = shallowRef("");
const workspaceProgressBarModel = shallowRef(false);

onMounted(async () => {
  const r = await workspacesStore.fetch();
  if (!r.ok) {
    console.error(r.error);
  }
});
</script>

<style scoped>
.empty,
.creation {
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

.creation {
  align-items: flex-start;

  h1 {
    align-self: center;
    text-align: center;
  }
}
</style>
