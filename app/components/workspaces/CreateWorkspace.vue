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

    <WorkspaceBaseOptions v-model="workspaceBaseSettingsModel" />

    <UiSelect
      v-model="workspaceTypeModel"
      :label="$t('workspaces.type')"
      :label-visible="true"
      :options="workspaceTypeOptions"
      :placeholder="$t('workspaces.type_placeholder')"
    />

    <WorkspaceOptions
      v-if="workspaceTypeModel"
      v-model="workspaceSettingsModel"
      :type="workspaceTypeModel.id as WorkspaceType"
    />

    <UiButton
      style="margin-top: var(--s-5)"
      :aria-label="$t('action.create')"
      :disabled="!isFormFilled"
      @click="handler"
    >
      {{ $t("action.create") }}
    </UiButton>
  </form>
</template>

<script
  lang="ts"
  setup
>
import { computed, shallowRef, watch } from "vue";
import { useI18n, useUserSession } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types";
import type { WorkspaceBaseSettings } from "~~/shared/types/workspaces/baseSettings.js";
import type {
  WorkspaceFull,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.ts";

import typesOptions from "~/constants/workspaces/typesOptions.ts";
import { DEFAULT_BASE_SETTINGS } from "~~/shared/constants/workspaces/baseSettings.js";

import useActiveWorkspaceStore from "~/stores/workspaces/active.ts";
import useWorkspacesStore from "~/stores/workspaces/index.ts";

import WorkspaceBaseOptions from "./WorkspaceBaseOptions.vue";
import WorkspaceOptions from "./WorkspaceOptions.vue";

const emit = defineEmits<{
  created: [];
}>();

const { locale } = useI18n();
const workspaceStore = useWorkspacesStore();
const activeWorkspaceStore = useActiveWorkspaceStore();
const { user } = useUserSession();

const workspaceNameModel = shallowRef("");
const workspaceDescriptionModel = shallowRef("");
const workspaceTypeModel = shallowRef<UiSelectOption | null>(null);
/**
 * Workspace type-specific settings, filled by `WorkspaceOptions`
 *
 * @description
 * `null` when no type is selected, the selected type has no settings, or
 * they are not initialized yet; an object of the type's settings otherwise
 */
const workspaceSettingsModel = shallowRef<WorkspaceFull["settings"] | null>(
  null,
);
/**
 * Base workspace settings, shared by all workspace types, filled by
 * `WorkspaceBaseOptions`
 */
const workspaceBaseSettingsModel = shallowRef<WorkspaceBaseSettings>({
  ...DEFAULT_BASE_SETTINGS,
});
const workspaceTypeOptions = computed<UiSelectOption[]>(() =>
  typesOptions(locale.value).map((option) => ({
    id: option.type,
    name: option.name,
    icon: option.icon,
  })),
);

// Reset settings model if type changed
watch(workspaceTypeModel, () => {
  workspaceSettingsModel.value = null;
});

const isFormFilled = computed(() => workspaceTypeModel.value !== null);

async function handler() {
  if (
    !(
      workspaceTypeModel.value?.id &&
      user.value?.id &&
      workspaceSettingsModel.value &&
      isFormFilled.value
    )
  ) {
    return;
  }

  const createResponse = await workspaceStore.create([
    {
      id: null,
      baseSettings: workspaceBaseSettingsModel.value,
      createdAt: null,
      updatedAt: null,
      name:
        workspaceNameModel.value.length > 0 ? workspaceNameModel.value : null,
      description:
        workspaceDescriptionModel.value.length > 0
          ? workspaceDescriptionModel.value
          : null,
      type: workspaceTypeModel.value.id as WorkspaceType,
      userId: user.value.id,
      values: [],
      settings: workspaceSettingsModel.value,
    },
  ]);
  const fetchResponse = await workspaceStore.fetch();

  if (createResponse.ok && createResponse.data.success[0] && fetchResponse.ok) {
    activeWorkspaceStore.setActive(createResponse.data.success[0].id);
    emit("created");
  }
}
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

  @media (width < 80rem) {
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
