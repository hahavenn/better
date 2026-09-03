<template>
  <form class="creation">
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
</template>

<script
  lang="ts"
  setup
>
import { shallowRef } from "vue";

const workspaceNameModel = shallowRef("");
const workspaceDescriptionModel = shallowRef("");
const workspaceProgressBarModel = shallowRef(false);
</script>

<style scoped>
.creation {
  display: flex;
  flex-grow: 1;
  flex-direction: column;
  gap: var(--s-7);

  align-self: center;
  justify-content: center;

  max-width: 320px;

  align-items: flex-start;

  h1 {
    align-self: center;
    text-align: center;
  }

  p {
    text-align: center;
  }
}
</style>
