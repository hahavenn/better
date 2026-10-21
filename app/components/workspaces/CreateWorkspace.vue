<template>
  <form class="creation">
    <h1
      tabindex="-1"
      ref="headingRef"
    >
      {{ t("creation_title") }}
    </h1>

    <UiInput
      v-model="workspaceNameModel"
      v-model:is-valid="isNameValid"
      :label="t('name')"
      :label-visible="true"
      :max-length="MAX_WORKSPACE_NAME"
      :placeholder="t('name_example')"
    />

    <UiInput
      v-model="workspaceDescriptionModel"
      v-model:is-valid="isDescriptionValid"
      :label="t('description')"
      :label-visible="true"
      :max-length="MAX_WORKSPACE_DESCRIPTION"
      :placeholder="t('description_example')"
    />

    <WorkspaceBaseOptions v-model="workspaceBaseSettingsModel" />

    <UiSelect
      v-model="workspaceTypeModel"
      :highlight="isCreateAttempted && workspaceTypeModel === null"
      :label="t('type')"
      :label-visible="true"
      :options="workspaceTypeOptions"
      :placeholder="t('type_placeholder')"
      :required="true"
    />

    <WorkspaceOptions
      v-if="workspaceTypeModel"
      v-model="workspaceSettingsModel"
      :type="workspaceTypeModel.id as WorkspaceType"
    />

    <!-- Disabled only on overflow (its error is already shown by `UiInput`):
         a disabled button receives no clicks, so while the type is not
         selected the button stays clickable and highlights the select -->
    <UiButton
      data-action-log="workspace.create"
      style="margin-top: var(--s-5)"
      :disabled="!(isNameValid && isDescriptionValid)"
      :is-loading="isCreating || props.postCreatePending"
      :type="'button'"
      @click="handler"
    >
      {{ $t("action.create") }}
    </UiButton>
  </form>
</template>

<i18n
  lang="json"
  src="./CreateWorkspace.locales.json"
></i18n>

<script
  lang="ts"
  setup
>
import { computed, shallowRef, useTemplateRef, watch } from "vue";
import { useI18n, useUserSession } from "#imports";

import type { UiSelectOption } from "~/components/ui/Select/types";
import type { WorkspaceCreationPreset } from "~/types/workspaces/creation.js";
import type { WorkspaceBaseSettings } from "~~/shared/types/workspaces/baseSettings.js";
import type {
  WorkspaceBase,
  WorkspaceFull,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.ts";

import typesOptions from "~/constants/workspaces/typesOptions.ts";
import { DEFAULT_BASE_SETTINGS } from "~~/shared/constants/workspaces/baseSettings.js";
import {
  MAX_WORKSPACE_DESCRIPTION,
  MAX_WORKSPACE_NAME,
} from "~~/shared/constants/workspaces/index.js";

import useActiveWorkspaceStore from "~/stores/workspaces/active.ts";
import useWorkspacesStore from "~/stores/workspaces/index.ts";

import useToast from "~/composables/useToast.ts";

import WorkspaceBaseOptions from "./WorkspaceBaseOptions.vue";
import WorkspaceOptions from "./WorkspaceOptions.vue";

const props = defineProps<{
  initialType?: WorkspaceType | null;
  postCreatePending?: boolean;
  preset?: WorkspaceCreationPreset | null;
}>();

const emit = defineEmits<{
  created: [
    workspace: Pick<WorkspaceBase, "id" | "type">,
  ];
}>();

const { locale, t } = useI18n({
  useScope: "local",
});
const workspaceStore = useWorkspacesStore();
const activeWorkspaceStore = useActiveWorkspaceStore();
const { user } = useUserSession();
const toast = useToast();
const headingRef = useTemplateRef<HTMLElement>("headingRef");

const workspaceNameModel = shallowRef("");
const workspaceDescriptionModel = shallowRef("");
/**
 * Whether the name and description inputs are valid (filled within their
 * max length), reported by `UiInput` via the `isValid` model
 */
const isNameValid = shallowRef(true);
const isDescriptionValid = shallowRef(true);
const workspaceTypeOptions = computed<UiSelectOption[]>(() =>
  typesOptions(locale.value).map((option) => ({
    id: option.type,
    name: option.name,
    icon: option.icon,
  })),
);
const workspaceTypeModel = shallowRef<UiSelectOption | null>(
  props.initialType
    ? (workspaceTypeOptions.value.find(
        (option) => option.id === props.initialType,
      ) ?? null)
    : null,
);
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
// Reset settings model if type changed
watch(workspaceTypeModel, () => {
  workspaceSettingsModel.value = null;
});

const isFormCorrect = computed(
  () =>
    workspaceTypeModel.value !== null &&
    isNameValid.value &&
    isDescriptionValid.value,
);
/**
 * Whether the user has already tried to create the workspace with an
 * incorrect form
 *
 * @description
 * After the first failed attempt, fields that must be filled in (the type
 * select) stay highlighted until they become correct
 */
const isCreateAttempted = shallowRef(false);
/**
 * Whether the workspace creation request is in flight
 *
 * @description
 * Puts the submit button into the loader state and blocks repeated submits
 * until the create + refetch round trip is finished
 */
const isCreating = shallowRef(false);

async function handler() {
  if (isCreating.value || props.postCreatePending) {
    return;
  }

  if (!isFormCorrect.value) {
    isCreateAttempted.value = true;
    return;
  }

  if (
    !(
      workspaceTypeModel.value?.id &&
      user.value?.id &&
      workspaceSettingsModel.value &&
      isFormCorrect.value
    )
  ) {
    return;
  }

  isCreating.value = true;

  // The API accepts an array, but the app creates a single workspace at a
  // time (see `workspacesStore.create`), so only the first result is handled.
  // Batch creation will need per-item success/failure reporting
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
      values:
        props.preset?.type === workspaceTypeModel.value.id
          ? props.preset.values
          : [],
      settings: workspaceSettingsModel.value,
    },
  ]);

  if (!createResponse.ok) {
    // The error toast is shown by the store request; keep the form as-is, so
    // the user can retry the creation
    isCreating.value = false;
    return;
  }

  const [createdWorkspace] = createResponse.data.success;
  if (!createdWorkspace) {
    // The API reports a failed creation without an HTTP error (207) — with a
    // single workspace it means nothing was created
    isCreating.value = false;
    toast.show({
      description: t("errors.create_failed"),
      type: "error",
    });
    return;
  }

  // Best-effort refresh of the list so the created workspace becomes visible;
  // a failure here is only a warning — the workspace itself is already created
  await workspaceStore.fetch(undefined, {
    onError: "warning",
  });

  isCreating.value = false;

  activeWorkspaceStore.setActive(createdWorkspace.id);
  emit("created", {
    id: createdWorkspace.id,
    type: workspaceTypeModel.value.id as WorkspaceType,
  });
}

defineExpose({
  focusHeading: () => headingRef.value?.focus(),
});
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
