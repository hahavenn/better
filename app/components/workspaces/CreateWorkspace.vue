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

    <UiSelect
      v-model="workspaceTypeModel"
      :label="$t('workspaces.type')"
      :label-visible="true"
      :options="workspaceTypeOptions"
      :placeholder="$t('workspaces.type_placeholder')"
    />

    <WorkspaceOptions
      v-if="workspaceTypeModel"
      :type="workspaceTypeModel.id"
    />

    <UiButton
      style="margin-top: var(--s-5)"
      :aria-label="$t('action.create')"
      :disabled="!isFormFilled"
    >
      {{ $t("action.create") }}
    </UiButton>
  </form>
</template>

<script
  lang="ts"
  setup
>
import { computed, shallowRef } from "vue";
import { useI18n } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types";

import workspaceTypesOptions from "~/constants/workspaces/typesOptions";

import WorkspaceOptions from "./WorkspaceOptions.vue";

const { t } = useI18n();

const workspaceNameModel = shallowRef("");
const workspaceDescriptionModel = shallowRef("");
const workspaceTypeModel = shallowRef<UiSelectOption | null>(null);
const workspaceTypeOptions = computed<UiSelectOption[]>(() =>
  workspaceTypesOptions(t).map((option) => ({
    id: option.type,
    name: option.name,
  })),
);

const isFormFilled = computed(
  () =>
    workspaceNameModel.value.trim().length > 0 &&
    workspaceDescriptionModel.value.trim().length > 0 &&
    workspaceTypeModel.value !== null,
);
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

  @media (width < 1280px) {
    justify-content: flex-start;
  }

  h1 {
    align-self: center;
    text-align: center;
  }

  p {
    text-align: center;
  }
}
</style>
